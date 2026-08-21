import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { OrderRepository } from '../repositories/order.repository';
import { UserServiceClient } from '../clients/user-service.client';
import { ProductServiceClient } from '../clients/product-service.client';
import { OrderEventPublisher } from '../events/order-event.publisher';
import { OrderDto, CreateOrderRequest } from '@apiguard/shared-types';
import * as crypto from 'crypto';

@Injectable()
export class OrderService {
  constructor(
    private readonly orderRepo: OrderRepository,
    private readonly userClient: UserServiceClient,
    private readonly productClient: ProductServiceClient,
    private readonly eventPublisher: OrderEventPublisher
  ) {}

  async getAllOrders(userId?: string, limit = 50, offset = 0): Promise<OrderDto[]> {
    return this.orderRepo.findAll(userId, limit, offset);
  }

  async getOrderById(id: string): Promise<OrderDto> {
    const order = await this.orderRepo.findById(id);
    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }
    return order;
  }

  async createOrder(
    userId: string,
    request: CreateOrderRequest,
    context?: { correlationId?: string; requestId?: string }
  ): Promise<OrderDto> {
    if (!request.items || request.items.length === 0) {
      throw new BadRequestException('Order must contain at least one item');
    }

    // 1. Validate user via User Service REST call (Strict database isolation)
    const user = await this.userClient.getUserById(userId, context);
    if (!user) {
      throw new BadRequestException(`Invalid user ID: ${userId}. User does not exist or is inactive.`);
    }

    // 2. Validate products and calculate total via Product Service REST call
    const orderItems: Array<{
      productId: string;
      productName: string;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
    }> = [];
    let totalAmount = 0;

    for (const item of request.items) {
      if (item.quantity <= 0) {
        throw new BadRequestException(`Quantity for product ${item.productId} must be greater than 0`);
      }

      const product = await this.productClient.getProductById(item.productId, context);
      if (!product) {
        throw new BadRequestException(`Product with ID ${item.productId} does not exist`);
      }

      if (product.status !== 'active') {
        throw new BadRequestException(`Product ${product.name} is currently not available for purchase`);
      }

      const unitPrice = product.price;
      const itemTotal = unitPrice * item.quantity;
      totalAmount += itemTotal;

      orderItems.push({
        productId: product.id,
        productName: product.name, // Snapshot name
        quantity: item.quantity,
        unitPrice, // Snapshot price
        totalPrice: itemTotal,
      });
    }

    // 3. Generate unique order number
    const orderNumber = `ORD-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    // 4. Save order to order_db in PENDING status
    const createdOrder = await this.orderRepo.createOrderWithItems({
      orderNumber,
      userId,
      totalAmount,
      currency: 'USD',
      shippingAddress: request.shippingAddress,
      items: orderItems,
    });

    // 5. Publish OrderCreated asynchronous event to RabbitMQ
    await this.eventPublisher.publishOrderCreated(
      {
        orderId: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        userId,
        items: orderItems.map((i) => ({
          productId: i.productId,
          productName: i.productName,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        })),
        totalAmount,
        currency: 'USD',
      },
      context?.correlationId
    );

    return createdOrder;
  }

  async cancelOrder(id: string, reason = 'Customer requested cancellation'): Promise<OrderDto> {
    const order = await this.getOrderById(id);
    if (order.status === 'CANCELLED' || order.status === 'SHIPPED') {
      throw new BadRequestException(`Cannot cancel order in ${order.status} state`);
    }

    const cancelledOrder = await this.orderRepo.updateOrderStatus(id, 'CANCELLED', 'customer');
    if (!cancelledOrder) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    // Publish OrderCancelled event to release inventory
    await this.eventPublisher.publishOrderCancelled({
      orderId: cancelledOrder.id,
      orderNumber: cancelledOrder.orderNumber,
      userId: cancelledOrder.userId,
      reason,
      cancelledAt: new Date().toISOString(),
    });

    return cancelledOrder;
  }
}
