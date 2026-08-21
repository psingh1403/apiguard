import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { loadProductServiceConfig } from '@apiguard/shared-config';
import { createLogger } from '@apiguard/shared-logger';
import { setupSwagger } from '@apiguard/shared-utils';

async function bootstrap() {
  const config = loadProductServiceConfig();
  const logger = createLogger('product-service');

  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: '*' });

  setupSwagger(app, {
    title: 'APIGuard Product Service API',
    description: 'Product catalog, categories, pricing, and atomic inventory management',
    version: '1.0.0',
    tag: 'Products & Inventory',
  });

  await app.listen(config.PORT);
  logger.info(`Product Service is running on port ${config.PORT} (Database: product_db)`);
  logger.info(`Swagger UI available at http://localhost:${config.PORT}/docs`);
}
bootstrap();
