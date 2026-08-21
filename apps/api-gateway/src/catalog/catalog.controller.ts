import { Controller, Get, Res, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse } from '@nestjs/swagger';
import { UnifiedCatalogService } from './unified-catalog.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request, Response } from 'express';

@ApiTags('Unified API Catalog')
@Controller('api/catalog')
export class CatalogController {
  constructor(private readonly catalogService: UnifiedCatalogService) {}

  @Get('openapi.json')
  @ApiOperation({ summary: 'Unified OpenAPI specification JSON', description: 'Returns aggregated OpenAPI 3.0 schema across all APIGuard platform services' })
  @SwaggerResponse({ status: 200, description: 'Unified OpenAPI document' })
  async getUnifiedOpenApi(@Res() res: Response) {
    const spec = await this.catalogService.getUnifiedOpenApiSpec();
    res.setHeader('Content-Type', 'application/json');
    return res.json(spec);
  }

  @Get('apis')
  @ApiOperation({ summary: 'List published platform APIs', description: 'Returns catalog list of managed APIs' })
  @SwaggerResponse({ status: 200, description: 'Catalog list of APIs' })
  async getCatalogApis(@Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const apis = await this.catalogService.getCatalogSummary();
    return createSuccessResponse(apis, requestId, undefined, correlationId);
  }
}
