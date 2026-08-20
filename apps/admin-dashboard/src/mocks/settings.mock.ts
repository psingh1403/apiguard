import {
  GeneralSettings,
  GatewaySettings,
  AuthSettings,
  RateLimitSettings,
  LoggingTracingSettings,
  CorsSettings,
  NotificationSettings,
} from '../types/settings.types'

export const mockGeneralSettings: GeneralSettings = {
  platformName: 'APIGuard Gateway & Observability Platform',
  environment: 'production',
  timezone: 'UTC (Coordinated Universal Time)',
  retentionDays: 30,
  telemetryEnabled: true,
}

export const mockGatewaySettings: GatewaySettings = {
  port: 3000,
  requestTimeoutMs: 30000,
  connectionTimeoutMs: 5000,
  maxPayloadSizeBytes: 10485760, // 10MB
  retryCount: 2,
  logLevel: 'info',
  workerThreads: 4,
  healthCheckIntervalSec: 5,
}

export const mockAuthSettings: AuthSettings = {
  jwtIssuer: 'https://auth.apiguard.dev',
  jwtAlgorithm: 'RS256',
  jwtPublicKey: '-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA0...\n-----END PUBLIC KEY-----',
  tokenExpirySeconds: 3600,
  refreshTokenExpiryDays: 30,
  apiKeyPrefix: 'ag_live_',
  authHeaderName: 'Authorization',
  apiKeyHeaderName: 'X-API-Key',
}

export const mockRateLimitSettings: RateLimitSettings = {
  defaultPolicy: 'Public API Default',
  defaultLimit: 100,
  defaultWindow: 'MINUTE',
  redisClusterUrl: 'redis://redis-cluster.apiguard.internal:6379',
  keyPrefix: 'apiguard:ratelimit:',
  fallbackOnCacheFailure: 'ALLOW',
  enableIpThrottling: true,
}

export const mockLoggingTracingSettings: LoggingTracingSettings = {
  logFormat: 'JSON',
  openTelemetryEndpoint: 'http://otel-collector:4318/v1/traces',
  samplingRatePercent: 100,
  propagateW3CTraceContext: true,
  includeRequestBodyInLogs: false,
  redactSensitiveHeaders: ['authorization', 'x-api-key', 'cookie', 'set-cookie'],
}

export const mockCorsSettings: CorsSettings = {
  enabled: true,
  allowedOrigins: ['https://app.apiguard.dev', 'https://admin.apiguard.dev', 'http://localhost:5173'],
  allowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type', 'X-API-Key', 'X-Request-ID', 'traceparent'],
  exposedHeaders: ['X-Request-ID', 'X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset'],
  allowCredentials: true,
  maxAgeSeconds: 86400,
}

export const mockNotificationSettings: NotificationSettings = {
  slackWebhookUrl: '',
  pagerDutyApiKey: '',
  emailAlertRecipients: ['alerts-sre@example.com', 'oncall@example.com'],
  notifyOnCriticalAlertsOnly: false,
}
