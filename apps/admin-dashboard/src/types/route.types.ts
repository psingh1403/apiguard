import { HttpMethod, AuthType } from './common.types'

export interface RoutePlugin {
  id: string
  name: string
  enabled: boolean
  config?: Record<string, unknown>
}

export interface Route {
  id: string
  name: string
  path: string
  method: HttpMethod
  serviceId: string
  serviceName: string
  targetUrl: string
  authType: AuthType
  rateLimitPolicyId?: string
  rateLimitPolicyName?: string
  rateLimitFormatted?: string
  timeoutMs: number
  retryCount: number
  corsEnabled: boolean
  enabled: boolean
  createdAt: string
  updatedAt: string
  // Operational Metrics
  requestsCount24h: number
  avgLatencyMs: number
  errorRatePercent: number
  plugins: RoutePlugin[]
}

export interface RouteFormData {
  name: string
  path: string
  method: HttpMethod
  serviceId: string
  targetUrl: string
  authType: AuthType
  rateLimitPolicyId?: string
  timeoutMs: number
  retryCount: number
  corsEnabled: boolean
  enabled: boolean
}
