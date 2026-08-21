import { Controller, Get, Post, Param, Body, Req } from '@nestjs/common';
import { InventoryService } from '../services/inventory.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';

@Controller('api/v1/inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get(':productId')
  async getInventory(@Param('productId') productId: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const inv = await this.inventoryService.getInventoryByProductId(productId);
    return createSuccessResponse(inv, requestId, undefined, correlationId);
  }

  @Post('reserve')
  async reserveStock(
    @Body() body: { items: Array<{ productId: string; quantity: number }> },
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const result = await this.inventoryService.reserveStock(body.items);
    return createSuccessResponse(result, requestId, undefined, correlationId);
  }

  @Post('release')
  async releaseStock(
    @Body() body: { items: Array<{ productId: string; quantity: number }> },
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    await this.inventoryService.releaseStock(body.items);
    return createSuccessResponse({ success: true }, requestId, undefined, correlationId);
  }
}
