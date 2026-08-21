import { Controller, Get, Res } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { getMetrics } from '@apiguard/shared-observability';
import type { Response } from 'express';

@Controller()
export class HealthController {
  constructor(private readonly db: DatabaseService) {}

  @Get('health')
  health() {
    return {
      service: 'product-service',
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptimeSeconds: process.uptime(),
    };
  }

  @Get('ready')
  async ready(@Res() res: Response) {
    const isDbHealthy = await this.db.healthCheck();
    if (isDbHealthy) {
      return res.status(200).json({
        service: 'product-service',
        status: 'ready',
        database: 'connected (product_db)',
        timestamp: new Date().toISOString(),
      });
    } else {
      return res.status(503).json({
        service: 'product-service',
        status: 'not_ready',
        database: 'disconnected',
        timestamp: new Date().toISOString(),
      });
    }
  }

  @Get('metrics')
  async metrics(@Res() res: Response) {
    res.setHeader('Content-Type', 'text/plain');
    const metricsData = await getMetrics();
    return res.send(metricsData);
  }
}
