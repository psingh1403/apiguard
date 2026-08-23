import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { loadGatewayConfig } from '@apiguard/shared-config';
import { createLogger } from '@apiguard/shared-logger';
import { setupSwagger } from '@apiguard/shared-utils';
import { json, urlencoded } from 'express';

async function bootstrap() {
  const config = loadGatewayConfig();
  const logger = createLogger('api-gateway');

  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: config.CORS_ORIGIN });

  // Increase payload limit to 10mb for avatar uploads and larger payloads
  app.use(json({ limit: '10mb' }));
  app.use(urlencoded({ limit: '10mb', extended: true }));

  setupSwagger(app, {
    title: 'APIGuard Platform API Gateway & Unified Catalog',
    description: 'Central entry point, reverse proxy, distributed rate limiting, and unified API catalog',
    version: '1.0.0',
    tag: 'Platform Gateway',
  });

  await app.listen(config.GATEWAY_PORT, config.GATEWAY_HOST);
  logger.info(`APIGuard API Gateway is running on http://${config.GATEWAY_HOST}:${config.GATEWAY_PORT}`);
  logger.info(`Unified Swagger documentation available at http://localhost:${config.GATEWAY_PORT}/docs`);
}
bootstrap();
