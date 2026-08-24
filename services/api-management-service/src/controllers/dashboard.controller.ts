import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { DashboardService } from '../services/dashboard.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';

@ApiTags('Dashboard Overview')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Get unified dashboard overview metrics and telemetry', description: 'Aggregated KPIs, live traffic series, status distribution, top active routes, and recent alerts' })
  @SwaggerResponse({ status: 200, description: 'Unified dashboard snapshot' })
  async getOverview(@Query('timeRange') timeRange: string, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const overview = await this.dashboardService.getOverview(timeRange || '24h');
    return createSuccessResponse(overview, requestId, undefined, correlationId);
  }
}
