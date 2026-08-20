import { z } from 'zod';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load root .env file if present
dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../../.env') });

export const BaseConfigSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

export const GatewayConfigSchema = BaseConfigSchema.extend({
  GATEWAY_PORT: z.coerce.number().default(3000),
  GATEWAY_HOST: z.string().default('0.0.0.0'),
  CORS_ORIGIN: z.string().default('*'),
  JWT_SECRET: z.string().default('super_secret_apiguard_jwt_development_key_change_in_production_32chars'),
  JWT_EXPIRATION: z.string().default('1d'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379),
  DATABASE_URL: z.string().default('postgresql://postgres:postgres@localhost:5432/apiguard?schema=public'),
  USER_SERVICE_URL: z.string().default('http://localhost:3001'),
  PRODUCT_SERVICE_URL: z.string().default('http://localhost:3002'),
  ORDER_SERVICE_URL: z.string().default('http://localhost:3003'),
});

export const ServiceConfigSchema = BaseConfigSchema.extend({
  PORT: z.coerce.number(),
  SERVICE_NAME: z.string(),
  DATABASE_URL: z.string().optional(),
  REDIS_URL: z.string().optional(),
  RABBITMQ_URL: z.string().default('amqp://guest:guest@localhost:5672'),
  JWT_SECRET: z.string().default('super_secret_apiguard_jwt_development_key_change_in_production_32chars'),
});

export type BaseConfig = z.infer<typeof BaseConfigSchema>;
export type GatewayConfig = z.infer<typeof GatewayConfigSchema>;
export type ServiceConfig = z.infer<typeof ServiceConfigSchema>;

export function loadGatewayConfig(env = process.env): GatewayConfig {
  return GatewayConfigSchema.parse(env);
}

export function loadServiceConfig(env = process.env): ServiceConfig {
  return ServiceConfigSchema.parse(env);
}
