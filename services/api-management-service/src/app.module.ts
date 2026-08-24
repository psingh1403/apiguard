import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { ServiceRepository } from './repositories/service.repository';
import { ApiRepository } from './repositories/api.repository';
import { ApiVersionRepository } from './repositories/api-version.repository';
import { ApiKeyRepository } from './repositories/api-key.repository';
import { RouteRepository } from './repositories/route.repository';
import { RateLimitRepository } from './repositories/rate-limit.repository';
import { ConsumerRepository } from './repositories/consumer.repository';
import { AlertRepository } from './repositories/alert.repository';
import { AuditRepository } from './repositories/audit.repository';
import { SettingsRepository } from './repositories/settings.repository';

import { ServiceRegistryService } from './services/service-registry.service';
import { ApiRegistryService } from './services/api-registry.service';
import { ApiVersionService } from './services/api-version.service';
import { ApiKeyService } from './services/api-key.service';
import { RouteService } from './services/route.service';
import { RateLimitPolicyService } from './services/rate-limit-policy.service';
import { ConsumerService } from './services/consumer.service';
import { AnalyticsService } from './services/analytics.service';
import { LogsService } from './services/logs.service';
import { ObservabilityService } from './services/observability.service';
import { AlertService } from './services/alert.service';
import { AdminAuditService } from './services/admin-audit.service';
import { SettingsService } from './services/settings.service';
import { DashboardService } from './services/dashboard.service';
import { RedisPublisherService } from './services/redis-publisher.service';
import { SchemaDiffService } from './services/schema-diff.service';
import { HealthProbeSchedulerService } from './services/health-probe.scheduler';

import { ServiceController } from './controllers/service.controller';
import { ApiController } from './controllers/api.controller';
import { ApiVersionController } from './controllers/api-version.controller';
import { ApiKeyController } from './controllers/api-key.controller';
import { RouteController } from './controllers/route.controller';
import { RateLimitController } from './controllers/rate-limit.controller';
import { ConsumerController } from './controllers/consumer.controller';
import { AnalyticsController } from './controllers/analytics.controller';
import { LogsController } from './controllers/logs.controller';
import { ObservabilityController } from './controllers/observability.controller';
import { AlertController } from './controllers/alert.controller';
import { SettingsController } from './controllers/settings.controller';
import { DashboardController } from './controllers/dashboard.controller';
import { AdminAuditController } from './controllers/admin-audit.controller';
import { HealthController } from './controllers/health.controller';

import { httpRequestsTotal, httpRequestDurationSeconds } from '@apiguard/shared-observability';
import type { Request, Response, NextFunction } from 'express';

@Module({
  imports: [DatabaseModule],
  controllers: [
    ServiceController,
    ApiController,
    ApiVersionController,
    ApiKeyController,
    RouteController,
    RateLimitController,
    ConsumerController,
    AnalyticsController,
    LogsController,
    ObservabilityController,
    AlertController,
    SettingsController,
    DashboardController,
    AdminAuditController,
    HealthController,
  ],
  providers: [
    ServiceRepository,
    ApiRepository,
    ApiVersionRepository,
    ApiKeyRepository,
    RouteRepository,
    RateLimitRepository,
    ConsumerRepository,
    AlertRepository,
    AuditRepository,
    SettingsRepository,
    ServiceRegistryService,
    ApiRegistryService,
    ApiVersionService,
    ApiKeyService,
    RouteService,
    RateLimitPolicyService,
    ConsumerService,
    AnalyticsService,
    LogsService,
    ObservabilityService,
    AlertService,
    AdminAuditService,
    SettingsService,
    DashboardService,
    RedisPublisherService,
    SchemaDiffService,
    HealthProbeSchedulerService,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply((req: Request, res: Response, next: NextFunction) => {
        const start = Date.now();
        res.on('finish', () => {
          const duration = (Date.now() - start) / 1000;
          const route = req.route?.path || req.baseUrl || req.path;
          httpRequestsTotal.inc({
            service: 'api-management-service',
            method: req.method,
            route,
            status_code: res.statusCode.toString(),
          });
          httpRequestDurationSeconds.observe(
            {
              service: 'api-management-service',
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

