export interface GeneralSettings {
  platformName: string
  environment: 'development' | 'staging' | 'production'
  timezone: string
  retentionDays: number
  telemetryEnabled: boolean
}

export interface GatewaySettings {
  port: number
  requestTimeoutMs: number
  connectionTimeoutMs: number
  maxPayloadSizeBytes: number
  retryCount: number
  logLevel: 'debug' | 'info' | 'warn' | 'error'
  workerThreads: number
  healthCheckIntervalSec: number
}

export interface AuthSettings {
  jwtIssuer: string
  jwtAlgorithm: 'RS256' | 'HS256' | 'ES256'
  jwtPublicKey: string
  tokenExpirySeconds: number
  refreshTokenExpiryDays: number
  apiKeyPrefix: string
  authHeaderName: string
  apiKeyHeaderName: string
}

export interface RateLimitSettings {
  defaultPolicy: string
  defaultLimit: number
  defaultWindow: string
  redisClusterUrl: string
  keyPrefix: string
  fallbackOnCacheFailure: 'ALLOW' | 'BLOCK'
  enableIpThrottling: boolean
}

export interface LoggingTracingSettings {
  logFormat: 'JSON' | 'TEXT'
  openTelemetryEndpoint: string
  samplingRatePercent: number
  propagateW3CTraceContext: boolean
  includeRequestBodyInLogs: boolean
  redactSensitiveHeaders: string[]
}

export interface CorsSettings {
  enabled: boolean
  allowedOrigins: string[]
  allowedMethods: string[]
  allowedHeaders: string[]
  exposedHeaders: string[]
  allowCredentials: boolean
  maxAgeSeconds: number
}

export interface NotificationSettings {
  slackWebhookUrl: string
  pagerDutyApiKey: string
  emailAlertRecipients: string[]
  notifyOnCriticalAlertsOnly: boolean
}
