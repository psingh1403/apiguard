import { Controller, Get, Post, Param, Body, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { CategoryService } from '../services/category.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';

@ApiTags('Product Categories')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/categories')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @Get()
  @ApiOperation({ summary: 'List categories', description: 'Retrieve product taxonomy and hierarchy' })
  @SwaggerResponse({ status: 200, description: 'List of categories' })
  async getCategories(@Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const categories = await this.categoryService.getAllCategories();
    return createSuccessResponse(categories, requestId, undefined, correlationId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get category by ID' })
  @SwaggerResponse({ status: 200, description: 'Category details' })
  async getCategoryById(@Param('id') id: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const cat = await this.categoryService.getCategoryById(id);
    return createSuccessResponse(cat, requestId, undefined, correlationId);
  }

  @Post()
  @ApiOperation({ summary: 'Create category' })
  @SwaggerResponse({ status: 201, description: 'Category created' })
  async createCategory(@Body() body: { name: string; slug?: string }, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const cat = await this.categoryService.createCategory(body.name, body.slug);
    return createSuccessResponse(cat, requestId, undefined, correlationId);
  }
}
