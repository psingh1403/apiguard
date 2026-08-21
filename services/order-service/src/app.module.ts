import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { OrderRepository } from './repositories/order.repository';
import { UserServiceClient } from './clients/user-service.client';
import { ProductServiceClient } from './clients/product-service.client';
import { OrderEventPublisher } from './events/order-event.publisher';
import { OrderEventConsumer } from './events/order-event.consumer';
import { OrderService } from './services/order.service';
import { OrderController } from './controllers/order.controller';
import { HealthController } from './controllers/health.controller';
import { httpRequestsTotal, httpRequestDurationSeconds } from '@apiguard/shared-observability';
import { Request, Response, NextFunction } from 'express';

@Module({
  imports: [DatabaseModule],
  controllers: [OrderController, HealthController],
  providers: [
    OrderRepository,
    UserServiceClient,
    ProductServiceClient,
    OrderEventPublisher,
    OrderEventConsumer,
    OrderService,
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
            service: 'order-service',
            method: req.method,
            route,
            status_code: res.statusCode.toString(),
          });
          httpRequestDurationSeconds.observe(
            {
              service: 'order-service',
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
