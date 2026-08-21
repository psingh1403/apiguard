import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { ProductRepository } from './repositories/product.repository';
import { CategoryRepository } from './repositories/category.repository';
import { InventoryRepository } from './repositories/inventory.repository';
import { ProductService } from './services/product.service';
import { CategoryService } from './services/category.service';
import { InventoryService } from './services/inventory.service';
import { ProductEventConsumer } from './events/product-event.consumer';
import { ProductController } from './controllers/product.controller';
import { CategoryController } from './controllers/category.controller';
import { InventoryController } from './controllers/inventory.controller';
import { HealthController } from './controllers/health.controller';
import { httpRequestsTotal, httpRequestDurationSeconds } from '@apiguard/shared-observability';
import { Request, Response, NextFunction } from 'express';

@Module({
  imports: [DatabaseModule],
  controllers: [
    ProductController,
    CategoryController,
    InventoryController,
    HealthController,
  ],
  providers: [
    ProductRepository,
    CategoryRepository,
    InventoryRepository,
    ProductService,
    CategoryService,
    InventoryService,
    ProductEventConsumer,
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
            service: 'product-service',
            method: req.method,
            route,
            status_code: res.statusCode.toString(),
          });
          httpRequestDurationSeconds.observe(
            {
              service: 'product-service',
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
