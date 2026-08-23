import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { loadApiManagementConfig } from '@apiguard/shared-config';
import { createLogger } from '@apiguard/shared-logger';
import { setupSwagger } from '@apiguard/shared-utils';
import { json, urlencoded } from 'express';

async function bootstrap() {
  const config = loadApiManagementConfig();
  const logger = createLogger('api-management-service');

  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: '*' });

  app.use(json({ limit: '10mb' }));
  app.use(urlencoded({ limit: '10mb', extended: true }));

  setupSwagger(app, {
    title: 'APIGuard API Management Service',
    description: 'Service Registry, API Registry, API Versioning, API Key Management, and Policy Service',
    version: '1.0.0',
    tag: 'API Management',
  });

  await app.listen(config.PORT);
  logger.info(`API Management Service is running on port ${config.PORT} (Database: api_management_db)`);
  logger.info(`Swagger documentation available at http://localhost:${config.PORT}/docs`);
}
bootstrap();
