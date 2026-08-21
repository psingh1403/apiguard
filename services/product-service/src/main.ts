import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { loadProductServiceConfig } from '@apiguard/shared-config';
import { createLogger } from '@apiguard/shared-logger';

async function bootstrap() {
  const config = loadProductServiceConfig();
  const logger = createLogger('product-service');

  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: '*' });

  await app.listen(config.PORT);
  logger.info(`Product Service is running on port ${config.PORT} (Database: product_db)`);
}
bootstrap();
