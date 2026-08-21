import { Controller, Get, Post, Patch, Param, Body, Query, Req, Headers, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { OrderService } from '../services/order.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';

@ApiTags('Orders')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Get()
  @ApiOperation({ summary: 'List orders', description: 'Retrieve orders with user filtering and pagination' })
  @SwaggerResponse({ status: 200, description: 'List of orders with line items and status history' })
  async getOrders(
    @Query('userId') userId: string,
    @Query('limit') limit = '50',
    @Query('offset') offset = '0',
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const orders = await this.orderService.getAllOrders(userId, parseInt(limit, 10), parseInt(offset, 10));
    return createSuccessResponse(orders, requestId, undefined, correlationId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order by ID', description: 'Retrieve order items, total amount, shipping address, and audit trail' })
  @SwaggerResponse({ status: 200, description: 'Order details' })
  async getOrderById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const order = await this.orderService.getOrderById(id);
    return createSuccessResponse(order, requestId, undefined, correlationId);
  }

  @Post()
  @ApiOperation({ summary: 'Place a new order', description: 'Creates order in PENDING state and publishes OrderCreatedEvent to RabbitMQ to initiate asynchronous Saga fulfillment' })
  @SwaggerResponse({ status: 201, description: 'Order created and Saga started' })
  async createOrder(
    @Body() body: any,
    @Req() req: Request,
    @Headers('x-user-id') authUserId?: string
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = (req.headers['x-correlation-id'] as string) || 'corr_local';
    const userId = authUserId || body.userId;

    if (!userId) {
      throw new BadRequestException('User ID is required to place an order (via x-user-id header or body)');
    }

    const order = await this.orderService.createOrder(userId, body, { correlationId, requestId });
    return createSuccessResponse(order, requestId, undefined, correlationId);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel order', description: 'Cancels order and publishes OrderCancelledEvent to release reserved stock' })
  @SwaggerResponse({ status: 200, description: 'Order successfully cancelled' })
  async cancelOrder(
    @Param('id') id: string,
    @Body() body: any,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const order = await this.orderService.cancelOrder(id, body?.reason);
    return createSuccessResponse(order, requestId, undefined, correlationId);
  }
}
