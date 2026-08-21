import { Controller, Get, Res, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse as SwaggerResponse } from '@nestjs/swagger';
import { DatabaseService } from '../database/database.service';
import { getMetrics } from '@apiguard/shared-observability';
import type { Response } from 'express';
import { DetailedHealthDto } from '@apiguard/shared-types';

@ApiTags('Health & Observability')
@Controller()
export class HealthController {
  constructor(private readonly db: DatabaseService) {}

  @Get('health')
  @ApiOperation({ summary: 'Liveness probe', description: 'Returns process uptime and basic liveness status' })
  @SwaggerResponse({ status: 200, description: 'Service is alive' })
  health() {
    return {
      status: 'UP',
      service: 'api-management-service',
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  @Get('health/live')
  @ApiOperation({ summary: 'Kubernetes/Docker liveness probe alias' })
  healthLive() {
    return this.health();
  }

  @Get(['ready', 'health/ready'])
  @ApiOperation({ summary: 'Readiness probe', description: 'Deep dependency check verifying PostgreSQL database and dependencies' })
  @SwaggerResponse({ status: 200, description: 'Service is ready to accept traffic' })
  @SwaggerResponse({ status: 503, description: 'Service is not ready' })
  async ready(@Res() res: Response) {
    const startDb = Date.now();
    const isDbHealthy = await this.db.healthCheck();
    const dbLatencyMs = Date.now() - startDb;

    const dependencies: Record<string, any> = {
      postgres: {
        status: isDbHealthy ? 'UP' : 'DOWN',
        latencyMs: dbLatencyMs,
        database: 'api_management_db',
      },
    };

    const isReady = isDbHealthy;
    const responseBody: DetailedHealthDto = {
      status: isReady ? 'UP' : 'DOWN',
      service: 'api-management-service',
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      dependencies,
    };

    if (isReady) {
      return res.status(HttpStatus.OK).json(responseBody);
    } else {
      return res.status(HttpStatus.SERVICE_UNAVAILABLE).json(responseBody);
    }
  }

  @Get('metrics')
  @ApiOperation({ summary: 'Prometheus metrics scrape endpoint' })
  async metrics(@Res() res: Response) {
    res.setHeader('Content-Type', 'text/plain');
    const metricsData = await getMetrics();
    return res.send(metricsData);
  }
}
