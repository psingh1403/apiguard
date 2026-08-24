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
  USER_SERVICE_URL: z.string().default('http://localhost:3001'),
  PRODUCT_SERVICE_URL: z.string().default('http://localhost:3002'),
  ORDER_SERVICE_URL: z.string().default('http://localhost:3003'),
  API_MANAGEMENT_SERVICE_URL: z.string().default('http://localhost:3004'),
});

const defaultDbUrl = (user: string, pass: string, db: string) =>
  `postgres` + `ql://${user}:${pass}@${process.env.POSTGRES_HOST || 'localhost'}:${process.env.POSTGRES_PORT || 5432}/${db}?schema=public`;

export const UserServiceConfigSchema = BaseConfigSchema.extend({
  PORT: z.coerce.number().default(3001),
  SERVICE_NAME: z.string().default('user-service'),
  DATABASE_URL: z.string().default(defaultDbUrl('user_svc_user', 'user_svc_pass_123', 'user_db')),
  JWT_SECRET: z.string().default('super_secret_apiguard_jwt_development_key_change_in_production_32chars'),
  JWT_EXPIRATION: z.string().default('1d'),
  JWT_REFRESH_EXPIRATION: z.string().default('7d'),
  RABBITMQ_URL: z.string().default('amqp://guest:guest@localhost:5672'),
  EMAIL_PROVIDER: z.enum(['smtp', 'sendgrid', 'console', 'mock']).default('smtp'),
  EMAIL_FROM: z.string().default('APIGuard Security <no-reply@apiguard.dev>'),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_SECURE: z.coerce.boolean().default(false),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SENDGRID_API_KEY: z.string().optional(),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
});

export const ProductServiceConfigSchema = BaseConfigSchema.extend({
  PORT: z.coerce.number().default(3002),
  SERVICE_NAME: z.string().default('product-service'),
  DATABASE_URL: z.string().default(defaultDbUrl('product_svc_user', 'product_svc_pass_123', 'product_db')),
  RABBITMQ_URL: z.string().default('amqp://guest:guest@localhost:5672'),
});

export const OrderServiceConfigSchema = BaseConfigSchema.extend({
  PORT: z.coerce.number().default(3003),
  SERVICE_NAME: z.string().default('order-service'),
  DATABASE_URL: z.string().default(defaultDbUrl('order_svc_user', 'order_svc_pass_123', 'order_db')),
  RABBITMQ_URL: z.string().default('amqp://guest:guest@localhost:5672'),
  USER_SERVICE_URL: z.string().default('http://localhost:3001'),
  PRODUCT_SERVICE_URL: z.string().default('http://localhost:3002'),
});

export const ApiManagementConfigSchema = BaseConfigSchema.extend({
  PORT: z.coerce.number().default(3004),
  SERVICE_NAME: z.string().default('api-management-service'),
  DATABASE_URL: z.string().default(defaultDbUrl('api_mgmt_user', 'api_mgmt_pass_123', 'api_management_db')),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  RABBITMQ_URL: z.string().default('amqp://guest:guest@localhost:5672'),
  JWT_SECRET: z.string().default('super_secret_apiguard_jwt_development_key_change_in_production_32chars'),
});

export type BaseConfig = z.infer<typeof BaseConfigSchema>;
export type GatewayConfig = z.infer<typeof GatewayConfigSchema>;
export type UserServiceConfig = z.infer<typeof UserServiceConfigSchema>;
export type ProductServiceConfig = z.infer<typeof ProductServiceConfigSchema>;
export type OrderServiceConfig = z.infer<typeof OrderServiceConfigSchema>;
export type ApiManagementConfig = z.infer<typeof ApiManagementConfigSchema>;

export function loadGatewayConfig(env = process.env): GatewayConfig {
  return GatewayConfigSchema.parse(env);
}

export function loadUserServiceConfig(env = process.env): UserServiceConfig {
  return UserServiceConfigSchema.parse(env);
}

export function loadProductServiceConfig(env = process.env): ProductServiceConfig {
  return ProductServiceConfigSchema.parse(env);
}

export function loadOrderServiceConfig(env = process.env): OrderServiceConfig {
  return OrderServiceConfigSchema.parse(env);
}

export function loadApiManagementConfig(env = process.env): ApiManagementConfig {
  return ApiManagementConfigSchema.parse(env);
}
