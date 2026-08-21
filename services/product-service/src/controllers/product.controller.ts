import { Controller, Get, Post, Patch, Param, Body, Query, Req } from '@nestjs/common';
import { ProductService } from '../services/product.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';
import type { ProductStatus } from '@apiguard/shared-types';

@Controller('api/v1/products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Get()
  async getProducts(
    @Query('category') category: string,
    @Query('status') status: ProductStatus,
    @Req() req: Request
  ) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const products = await this.productService.getAllProducts(category, status);
    return createSuccessResponse(products, requestId, undefined, correlationId);
  }

  @Get(':id')
  async getProductById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const product = await this.productService.getProductById(id);
    return createSuccessResponse(product, requestId, undefined, correlationId);
  }

  @Post()
  async createProduct(@Body() body: any, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const product = await this.productService.createProduct(body);
    return createSuccessResponse(product, requestId, undefined, correlationId);
  }

  @Patch(':id')
  async updateProduct(@Param('id') id: string, @Body() body: any, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const product = await this.productService.updateProduct(id, body);
    return createSuccessResponse(product, requestId, undefined, correlationId);
  }
}
