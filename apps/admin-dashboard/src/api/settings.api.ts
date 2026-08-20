import { simulateDelay } from './client'
import {
  mockGeneralSettings,
  mockGatewaySettings,
  mockAuthSettings,
  mockRateLimitSettings,
  mockLoggingTracingSettings,
  mockCorsSettings,
  mockNotificationSettings,
} from '../mocks/settings.mock'
import {
  GeneralSettings,
  GatewaySettings,
  AuthSettings,
  RateLimitSettings,
  LoggingTracingSettings,
  CorsSettings,
  NotificationSettings,
} from '../types/settings.types'

let generalState = { ...mockGeneralSettings }
let gatewayState = { ...mockGatewaySettings }
let authState = { ...mockAuthSettings }
let rateLimitState = { ...mockRateLimitSettings }
let loggingState = { ...mockLoggingTracingSettings }
let corsState = { ...mockCorsSettings }
let notificationState = { ...mockNotificationSettings }

export const settingsApi = {
  async getAllSettings() {
    return simulateDelay({
      general: generalState,
      gateway: gatewayState,
      auth: authState,
      rateLimit: rateLimitState,
      logging: loggingState,
      cors: corsState,
      notification: notificationState,
    })
  },

  async updateGeneral(data: Partial<GeneralSettings>) {
    generalState = { ...generalState, ...data }
    return simulateDelay(generalState)
  },

  async updateGateway(data: Partial<GatewaySettings>) {
    gatewayState = { ...gatewayState, ...data }
    return simulateDelay(gatewayState)
  },

  async updateAuth(data: Partial<AuthSettings>) {
    authState = { ...authState, ...data }
    return simulateDelay(authState)
  },

  async updateRateLimit(data: Partial<RateLimitSettings>) {
    rateLimitState = { ...rateLimitState, ...data }
    return simulateDelay(rateLimitState)
  },

  async updateLogging(data: Partial<LoggingTracingSettings>) {
    loggingState = { ...loggingState, ...data }
    return simulateDelay(loggingState)
  },

  async updateCors(data: Partial<CorsSettings>) {
    corsState = { ...corsState, ...data }
    return simulateDelay(corsState)
  },

  async updateNotification(data: Partial<NotificationSettings>) {
    notificationState = { ...notificationState, ...data }
    return simulateDelay(notificationState)
  },
}
