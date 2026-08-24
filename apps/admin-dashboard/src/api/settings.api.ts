import { apiClient } from './client'
import {
  GeneralSettings,
  GatewaySettings,
  AuthSettings,
  RateLimitSettings,
  LoggingTracingSettings,
  CorsSettings,
  NotificationSettings,
} from '../types/settings.types'

export const settingsApi = {
  async getAllSettings() {
    try {
      const response = await apiClient.get('/settings')
      return response.data?.data
    } catch (error) {
      console.error('Failed to fetch settings from backend', error)
      return {
        general: { instanceName: 'APIGuard Cluster', environment: 'development', clusterRegion: 'us-east-1', adminEmail: 'admin@apiguard.dev', maintenanceMode: false },
        gateway: { port: 3000, host: '0.0.0.0', defaultTimeoutMs: 5000, maxRetries: 2, enableHttp2: true, enableGzip: true, enableWebSockets: true },
        auth: { jwtExpiration: '1d', jwtRefreshExpiration: '7d', apiKeyHeaderName: 'X-API-Key', allowAnonymousAccess: true, enforce2FAForAdmins: false },
        rateLimit: { globalLimitPerMin: 1000, burstMultiplier: 1.5, blockDurationSeconds: 60, failOpenOnRedisError: true },
        logging: { logLevel: 'info' as const, enableLokiStream: true, enableTraceContext: true, sampleRatePercent: 100 },
        cors: { allowedOrigins: ['*'], allowedMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key', 'X-Request-Id', 'X-Correlation-Id'], maxAgeSeconds: 86400 },
        notification: { emailAlertsEnabled: true, slackWebhookUrl: '', pagerDutyApiKey: '', incidentAutoResolveMinutes: 60 },
      }
    }
  },

  async updateGeneral(data: Partial<GeneralSettings>) {
    const response = await apiClient.patch('/settings/general', data)
    return response.data?.data
  },

  async updateGateway(data: Partial<GatewaySettings>) {
    const response = await apiClient.patch('/settings/gateway', data)
    return response.data?.data
  },

  async updateAuth(data: Partial<AuthSettings>) {
    const response = await apiClient.patch('/settings/auth', data)
    return response.data?.data
  },

  async updateRateLimit(data: Partial<RateLimitSettings>) {
    const response = await apiClient.patch('/settings/rate-limit', data)
    return response.data?.data
  },

  async updateLogging(data: Partial<LoggingTracingSettings>) {
    const response = await apiClient.patch('/settings/logging', data)
    return response.data?.data
  },

  async updateCors(data: Partial<CorsSettings>) {
    const response = await apiClient.patch('/settings/cors', data)
    return response.data?.data
  },

  async updateNotification(data: Partial<NotificationSettings>) {
    const response = await apiClient.patch('/settings/notifications', data)
    return response.data?.data
  },
}
