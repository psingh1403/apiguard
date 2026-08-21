import { OrderService } from '../src/services/order.service';
import { OrderRepository } from '../src/repositories/order.repository';
import { UserServiceClient } from '../src/clients/user-service.client';
import { ProductServiceClient } from '../src/clients/product-service.client';
import { OrderEventPublisher } from '../src/events/order-event.publisher';
import { OrderDto } from '@apiguard/shared-types';

describe('OrderService Unit Tests', () => {
  let orderService: OrderService;
  let mockOrderRepo: Partial<OrderRepository>;
  let mockUserClient: Partial<UserServiceClient>;
  let mockProductClient: Partial<ProductServiceClient>;
  let mockEventPublisher: Partial<OrderEventPublisher>;

  const sampleOrder: OrderDto = {
    id: '10000000-0000-0000-0000-000000000001',
    orderNumber: 'ORD-2026-0001',
    userId: 'a0000000-0000-0000-0000-000000000004',
    status: 'CONFIRMED',
    totalAmount: 5298.0,
    currency: 'USD',
    shippingAddress: '742 Evergreen Terrace, Springfield, OR',
    items: [
      {
        id: '20000000-0000-0000-0000-000000000001',
        orderId: '10000000-0000-0000-0000-000000000001',
        productId: 'f0000000-0000-0000-0000-000000000002',
        productName: 'APIGuard Enterprise License (1 Year)',
        quantity: 1,
        unitPrice: 4999.0,
        totalPrice: 4999.0,
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  beforeEach(() => {
    mockOrderRepo = {
      findAll: jest.fn().mockResolvedValue([sampleOrder]),
      findById: jest.fn().mockImplementation((id: string) => {
        if (id === sampleOrder.id) return Promise.resolve(sampleOrder);
        return Promise.resolve(null);
      }),
      createOrderWithItems: jest.fn().mockImplementation((data: any) => {
        return Promise.resolve({
          ...sampleOrder,
          id: 'new-order-id',
          orderNumber: data.orderNumber,
          userId: data.userId,
          status: 'PENDING',
          totalAmount: data.totalAmount,
          items: data.items,
        });
      }),
      updateOrderStatus: jest.fn().mockImplementation((id: string, newStatus: any) => {
        return Promise.resolve({
          ...sampleOrder,
          status: newStatus,
        });
      }),
    };

    mockUserClient = {
      getUserById: jest.fn().mockImplementation((id: string) => {
        if (id === 'a0000000-0000-0000-0000-000000000004') {
          return Promise.resolve({ id, email: 'alex@example.com', status: 'active' } as any);
        }
        return Promise.resolve(null);
      }),
    };

    mockProductClient = {
      getProductById: jest.fn().mockImplementation((id: string) => {
        if (id === 'f0000000-0000-0000-0000-000000000002') {
          return Promise.resolve({
            id,
            name: 'APIGuard Enterprise License',
            price: 4999.0,
            status: 'active',
          } as any);
        }
        return Promise.resolve(null);
      }),
    };

    mockEventPublisher = {
      publishOrderCreated: jest.fn().mockResolvedValue(undefined),
      publishOrderConfirmed: jest.fn().mockResolvedValue(undefined),
      publishOrderCancelled: jest.fn().mockResolvedValue(undefined),
    };

    orderService = new OrderService(
      mockOrderRepo as OrderRepository,
      mockUserClient as UserServiceClient,
      mockProductClient as ProductServiceClient,
      mockEventPublisher as OrderEventPublisher
    );
  });

  it('should list all orders', async () => {
    const orders = await orderService.getAllOrders();
    expect(orders).toHaveLength(1);
    expect(orders[0].orderNumber).toBe('ORD-2026-0001');
  });

  it('should create order after validating user and product across microservices', async () => {
    const order = await orderService.createOrder(
      'a0000000-0000-0000-0000-000000000004',
      {
        items: [{ productId: 'f0000000-0000-0000-0000-000000000002', quantity: 2 }],
        shippingAddress: '123 Test St',
      },
      { correlationId: 'corr_test_123', requestId: 'req_test_123' }
    );

    expect(order.status).toBe('PENDING');
    expect(mockUserClient.getUserById).toHaveBeenCalledWith(
      'a0000000-0000-0000-0000-000000000004',
      { correlationId: 'corr_test_123', requestId: 'req_test_123' }
    );
    expect(mockProductClient.getProductById).toHaveBeenCalledWith(
      'f0000000-0000-0000-0000-000000000002',
      { correlationId: 'corr_test_123', requestId: 'req_test_123' }
    );
    expect(mockEventPublisher.publishOrderCreated).toHaveBeenCalled();
  });

  it('should reject order creation if user does not exist in user-service', async () => {
    await expect(
      orderService.createOrder('invalid-user-id', {
        items: [{ productId: 'f0000000-0000-0000-0000-000000000002', quantity: 1 }],
      })
    ).rejects.toThrow();
  });

  it('should reject order creation if product does not exist in product-service', async () => {
    await expect(
      orderService.createOrder('a0000000-0000-0000-0000-000000000004', {
        items: [{ productId: 'invalid-product-id', quantity: 1 }],
      })
    ).rejects.toThrow();
  });

  it('should cancel order and publish OrderCancelled event', async () => {
    const cancelled = await orderService.cancelOrder('10000000-0000-0000-0000-000000000001');
    expect(cancelled.status).toBe('CANCELLED');
    expect(mockEventPublisher.publishOrderCancelled).toHaveBeenCalled();
  });
});
