import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { loadGatewayConfig } from '@apiguard/shared-config';
import { createLogger } from '@apiguard/shared-logger';

async function bootstrap() {
  const config = loadGatewayConfig();
  const logger = createLogger('api-gateway');

  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: config.CORS_ORIGIN });

  await app.listen(config.GATEWAY_PORT, config.GATEWAY_HOST);
  logger.info(`APIGuard API Gateway is running on http://${config.GATEWAY_HOST}:${config.GATEWAY_PORT}`);
}
bootstrap();
