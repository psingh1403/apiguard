import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { loadUserServiceConfig } from '@apiguard/shared-config';
import { createLogger } from '@apiguard/shared-logger';
import { setupSwagger } from '@apiguard/shared-utils';
import { json, urlencoded } from 'express';

async function bootstrap() {
  const config = loadUserServiceConfig();
  const logger = createLogger('user-service');

  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: '*' });

  // Increase payload limit to 10mb for avatar uploads and larger payloads
  app.use(json({ limit: '10mb' }));
  app.use(urlencoded({ limit: '10mb', extended: true }));

  setupSwagger(app, {
    title: 'APIGuard User Service API',
    description: 'Authentication, JWT token management, and user profile management',
    version: '1.0.0',
    tag: 'Authentication & Users',
  });

  await app.listen(config.PORT);
  logger.info(`User Service is running on port ${config.PORT} (Database: user_db)`);
  logger.info(`Swagger UI available at http://localhost:${config.PORT}/docs`);
}
bootstrap();
