import { Controller, Get, Post, Patch, Param, Body, Query, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { ProductService } from '../services/product.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';
import type { ProductStatus } from '@apiguard/shared-types';

@ApiTags('Product Catalog')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Get()
  @ApiOperation({ summary: 'List products', description: 'Retrieve products with optional category and status filtering' })
  @SwaggerResponse({ status: 200, description: 'List of products with inventory and pricing' })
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
  @ApiOperation({ summary: 'Get product by ID', description: 'Retrieve product details, current price, and available inventory' })
  @SwaggerResponse({ status: 200, description: 'Product details' })
  async getProductById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const product = await this.productService.getProductById(id);
    return createSuccessResponse(product, requestId, undefined, correlationId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new product', description: 'Add a product with initial price and inventory stock in product_db' })
  @SwaggerResponse({ status: 201, description: 'Product successfully created' })
  async createProduct(@Body() body: any, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const product = await this.productService.createProduct(body);
    return createSuccessResponse(product, requestId, undefined, correlationId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update product', description: 'Update product information, pricing, or status' })
  @SwaggerResponse({ status: 200, description: 'Product successfully updated' })
  async updateProduct(@Param('id') id: string, @Body() body: any, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const product = await this.productService.updateProduct(id, body);
    return createSuccessResponse(product, requestId, undefined, correlationId);
  }
}
