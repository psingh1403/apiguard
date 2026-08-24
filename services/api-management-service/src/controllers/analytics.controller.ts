import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { AnalyticsService } from '../services/analytics.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';
import type { AnalyticsFilterParams } from '@apiguard/shared-types';

@ApiTags('Platform Analytics (Prometheus)')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Get aggregated platform analytics summary', description: 'Query Prometheus metrics for total requests, RPS, error rates, p50/p95/p99 latency, and top routes' })
  @SwaggerResponse({ status: 200, description: 'Aggregated analytics summary' })
  async getOverview(@Query() query: AnalyticsFilterParams, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const summary = await this.analyticsService.getAnalyticsSummary(query);
    return createSuccessResponse(summary, requestId, undefined, correlationId);
  }

  @Get('requests')
  @ApiOperation({ summary: 'Get requests time-series', description: 'Retrieve request volume time series series data' })
  async getRequests(@Query() query: AnalyticsFilterParams, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const summary = await this.analyticsService.getAnalyticsSummary(query);
    return createSuccessResponse(summary.trafficSeries, requestId, undefined, correlationId);
  }

  @Get('latency')
  @ApiOperation({ summary: 'Get latency breakdown percentiles', description: 'Retrieve p50, p95, and p99 latency breakdowns over time' })
  async getLatency(@Query() query: AnalyticsFilterParams, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const summary = await this.analyticsService.getAnalyticsSummary(query);
    return createSuccessResponse(summary.latencyBreakdown, requestId, undefined, correlationId);
  }

  @Get('errors')
  @ApiOperation({ summary: 'Get status code distribution and error rate', description: 'Retrieve HTTP status code distributions' })
  async getErrors(@Query() query: AnalyticsFilterParams, @Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const summary = await this.analyticsService.getAnalyticsSummary(query);
    return createSuccessResponse(summary.statusDistribution, requestId, undefined, correlationId);
  }
}
