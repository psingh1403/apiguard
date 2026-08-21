import { Controller, Get, Res } from '@nestjs/common';
import { getMetrics } from '@apiguard/shared-observability';
import type { Response } from 'express';

@Controller()
export class HealthController {
  @Get('health')
  health() {
    return {
      service: 'api-gateway',
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptimeSeconds: process.uptime(),
    };
  }

  @Get('ready')
  ready(@Res() res: Response) {
    return res.status(200).json({
      service: 'api-gateway',
      status: 'ready',
      timestamp: new Date().toISOString(),
    });
  }

  @Get('metrics')
  async metrics(@Res() res: Response) {
    res.setHeader('Content-Type', 'text/plain');
    const metricsData = await getMetrics();
    return res.send(metricsData);
  }
}
