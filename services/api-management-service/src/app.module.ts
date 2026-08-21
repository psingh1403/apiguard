import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { ServiceRepository } from './repositories/service.repository';
import { ApiRepository } from './repositories/api.repository';
import { ApiVersionRepository } from './repositories/api-version.repository';
import { ApiKeyRepository } from './repositories/api-key.repository';
import { ServiceRegistryService } from './services/service-registry.service';
import { ApiRegistryService } from './services/api-registry.service';
import { ApiVersionService } from './services/api-version.service';
import { ApiKeyService } from './services/api-key.service';
import { ServiceController } from './controllers/service.controller';
import { ApiController } from './controllers/api.controller';
import { ApiVersionController } from './controllers/api-version.controller';
import { ApiKeyController } from './controllers/api-key.controller';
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
    HealthController,
  ],
  providers: [
    ServiceRepository,
    ApiRepository,
    ApiVersionRepository,
    ApiKeyRepository,
    ServiceRegistryService,
    ApiRegistryService,
    ApiVersionService,
    ApiKeyService,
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
