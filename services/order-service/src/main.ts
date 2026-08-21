import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { loadOrderServiceConfig } from '@apiguard/shared-config';
import { createLogger } from '@apiguard/shared-logger';
import { setupSwagger } from '@apiguard/shared-utils';

async function bootstrap() {
  const config = loadOrderServiceConfig();
  const logger = createLogger('order-service');

  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: '*' });

  setupSwagger(app, {
    title: 'APIGuard Order Service API',
    description: 'Order lifecycle management, status auditing, and asynchronous Saga orchestrations',
    version: '1.0.0',
    tag: 'Orders',
  });

  await app.listen(config.PORT);
  logger.info(`Order Service is running on port ${config.PORT} (Database: order_db)`);
  logger.info(`Swagger UI available at http://localhost:${config.PORT}/docs`);
}
bootstrap();
