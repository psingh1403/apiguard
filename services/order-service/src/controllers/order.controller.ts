import { Controller, Get, Post, Patch, Param, Body, Query, Req, Headers, BadRequestException } from '@nestjs/common';
import { OrderService } from '../services/order.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';
import type { CreateOrderRequest } from '@apiguard/shared-types';

@Controller('api/v1/orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Get()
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
  async getOrderById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const order = await this.orderService.getOrderById(id);
    return createSuccessResponse(order, requestId, undefined, correlationId);
  }

  @Post()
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
