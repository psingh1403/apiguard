import { HttpMethod } from './common.types'

export interface TimingBreakdown {
  authMs: number
  rateLimitMs: number
  routingMs: number
  backendMs: number
  totalMs: number
}

export interface RequestLog {
  id: string
  timestamp: string
  method: HttpMethod
  path: string
  statusCode: number
  latencyMs: number
  serviceId: string
  serviceName: string
  consumerId?: string
  consumerName?: string
  traceId: string
  spanId: string
  requestId: string
  correlationId: string
  clientIp: string
  userAgent: string
  requestHeaders: Record<string, string>
  responseHeaders: Record<string, string>
  timingBreakdown: TimingBreakdown
  retryCount: number
  rateLimited: boolean
  errorMessage?: string
}

export interface LogFilterParams {
  search?: string
  method?: string
  statusCode?: string
  serviceId?: string
  consumerId?: string
  traceId?: string
  timeRange?: string
  page: number
  limit: number
}
