import { Controller, All, Req, Res, HttpStatus } from '@nestjs/common';
import { ProxyService } from './proxy.service';
import { RedisRateLimiterService } from '../rate-limit/redis-rate-limiter.service';
import { createErrorResponse } from '@apiguard/shared-utils';
import type { Request, Response } from 'express';

@Controller('api/v1')
export class GatewayController {
  constructor(
    private readonly proxyService: ProxyService,
    private readonly rateLimiter: RedisRateLimiterService
  ) {}

  @All('*')
  async handleWildcard(@Req() req: Request, @Res() res: Response) {
    return this.processRequest(req, res);
  }

  @All()
  async handleRoot(@Req() req: Request, @Res() res: Response) {
    return this.processRequest(req, res);
  }

  private async processRequest(req: Request, res: Response) {
    const clientId =
      (req.headers['x-user-id'] as string) ||
      (req.headers['x-api-key'] as string) ||
      req.ip ||
      req.socket.remoteAddress ||
      'anonymous';

    const route = req.path;
    const rateLimit = await this.rateLimiter.checkRateLimit(clientId, route, 200, 60);

    res.setHeader('X-RateLimit-Limit', rateLimit.limit.toString());
    res.setHeader('X-RateLimit-Remaining', rateLimit.remaining.toString());
    res.setHeader('X-RateLimit-Reset', rateLimit.resetSeconds.toString());

    if (!rateLimit.allowed) {
      const requestId = (req.headers['x-request-id'] as string) || 'req_gateway';
      const correlationId = (req.headers['x-correlation-id'] as string) || 'corr_gateway';

      return res.status(HttpStatus.TOO_MANY_REQUESTS).json(
        createErrorResponse(
          'RATE_LIMIT_EXCEEDED',
          `Too many requests. Limit of ${rateLimit.limit} req/min exceeded. Try again in ${rateLimit.resetSeconds}s.`,
          HttpStatus.TOO_MANY_REQUESTS,
          requestId,
          { retryAfterSeconds: rateLimit.resetSeconds },
          req.path,
          correlationId
        )
      );
    }

    return this.proxyService.forward(req, res);
  }
}
