import { Controller, Get, Post, Param, Body, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { InventoryService } from '../services/inventory.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';

@ApiTags('Inventory Management')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get(':productId')
  @ApiOperation({ summary: 'Get product stock level', description: 'Retrieve available and reserved inventory count' })
  @SwaggerResponse({ status: 200, description: 'Inventory stock details' })
  async getInventory(@Param('productId') productId: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const inv = await this.inventoryService.getInventoryByProductId(productId);
    return createSuccessResponse(inv, requestId, undefined, correlationId);
  }

  @Post('reserve')
  @ApiOperation({ summary: 'Reserve inventory stock (Atomic)', description: 'Atomic row-level reservation with SELECT FOR UPDATE to prevent race conditions' })
  @SwaggerResponse({ status: 200, description: 'Inventory reservation successful' })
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
  @ApiOperation({ summary: 'Release reserved inventory stock', description: 'Releases previously reserved stock on order cancellation or timeout' })
  @SwaggerResponse({ status: 200, description: 'Inventory released' })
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
