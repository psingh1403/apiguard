import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { loadOrderServiceConfig } from '@apiguard/shared-config';
import { createLogger } from '@apiguard/shared-logger';

async function bootstrap() {
  const config = loadOrderServiceConfig();
  const logger = createLogger('order-service');

  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: '*' });

  await app.listen(config.PORT);
  logger.info(`Order Service is running on port ${config.PORT} (Database: order_db)`);
}
bootstrap();
