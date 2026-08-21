import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { loadUserServiceConfig } from '@apiguard/shared-config';
import { createLogger } from '@apiguard/shared-logger';

async function bootstrap() {
  const config = loadUserServiceConfig();
  const logger = createLogger('user-service');

  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: '*' });

  await app.listen(config.PORT);
  logger.info(`User Service is running on port ${config.PORT} (Database: user_db)`);
}
bootstrap();
