import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { RedisRateLimiterService } from './rate-limit/redis-rate-limiter.service';
import { DynamicRouteRegistry } from './proxy/dynamic-route.registry';
import { ProxyService } from './proxy/proxy.service';
import { GatewayController } from './proxy/gateway.controller';
import { HealthController } from './controllers/health.controller';
import { CatalogController } from './catalog/catalog.controller';
import { UnifiedCatalogService } from './catalog/unified-catalog.service';
import { JwtAuthGuard } from './authentication/jwt-auth.guard';
import { ApiKeyAuthGuard } from './authentication/api-key.guard';
import { UnifiedAuthGuard } from './authentication/unified-auth.guard';
import { RbacGuard } from './authorization/rbac.guard';
import { generateRequestId, generateCorrelationId } from '@apiguard/shared-utils';
import { httpRequestsTotal, httpRequestDurationSeconds } from '@apiguard/shared-observability';
import { Request, Response, NextFunction } from 'express';

@Module({
  imports: [],
  controllers: [HealthController, CatalogController, GatewayController],
  providers: [
    RedisRateLimiterService,
    DynamicRouteRegistry,
    ProxyService,
    UnifiedCatalogService,
    JwtAuthGuard,
    ApiKeyAuthGuard,
    UnifiedAuthGuard,
    RbacGuard,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply((req: Request, res: Response, next: NextFunction) => {
        // Inject Request ID and Correlation ID
        if (!req.headers['x-request-id']) {
          req.headers['x-request-id'] = generateRequestId();
        }
        if (!req.headers['x-correlation-id']) {
          req.headers['x-correlation-id'] = generateCorrelationId();
        }

        res.setHeader('X-Request-Id', req.headers['x-request-id'] as string);
        res.setHeader('X-Correlation-Id', req.headers['x-correlation-id'] as string);

        const start = Date.now();
        res.on('finish', () => {
          const duration = (Date.now() - start) / 1000;
          const route = req.route?.path || req.baseUrl || req.path;
          httpRequestsTotal.inc({
            service: 'api-gateway',
            method: req.method,
            route,
            status_code: res.statusCode.toString(),
          });
          httpRequestDurationSeconds.observe(
            {
              service: 'api-gateway',
              method: req.method,
              route,
              status_code: res.statusCode.toString(),
            },
            duration
          );
        });

        next();
      })
      .forRoutes('*');
  }
}
