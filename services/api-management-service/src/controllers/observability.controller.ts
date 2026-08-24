import { Controller, Get, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { ObservabilityService } from '../services/observability.service';
import { createSuccessResponse } from '@apiguard/shared-utils';
import type { Request } from 'express';

@ApiTags('Observability & Service Health')
@ApiBearerAuth('bearer')
@ApiSecurity('api-key')
@Controller('api/v1/observability')
export class ObservabilityController {
  constructor(private readonly observabilityService: ObservabilityService) {}

  @Get('telemetry')
  @ApiOperation({ summary: 'Get full cluster telemetry and health state', description: 'Aggregated health checks across Gateway, User, Product, Order, API Management services, PostgreSQL, Redis, RabbitMQ, Prometheus, and Loki' })
  @SwaggerResponse({ status: 200, description: 'Cluster telemetry snapshot' })
  async getTelemetry(@Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const telemetry = await this.observabilityService.getTelemetry();
    return createSuccessResponse(telemetry, requestId, undefined, correlationId);
  }

  @Get('health')
  @ApiOperation({ summary: 'Get platform aggregated health status', description: 'Quick status of cluster components' })
  @SwaggerResponse({ status: 200, description: 'Platform health status' })
  async getHealth(@Req() req: Request) {
    const requestId = (req.headers['x-request-id'] as string) || 'req_local';
    const correlationId = req.headers['x-correlation-id'] as string;
    const telemetry = await this.observabilityService.getTelemetry();
    return createSuccessResponse(
      {
        status: telemetry.systemStatus,
        services: telemetry.services,
        infrastructure: telemetry.infrastructure,
      },
      requestId,
      undefined,
      correlationId
    );
  }
}
