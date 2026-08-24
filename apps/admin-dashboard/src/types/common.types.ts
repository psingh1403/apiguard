export type Environment = 'development' | 'staging' | 'production'

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'OPTIONS' | 'HEAD' | 'ALL'

export type HealthStatus = 'healthy' | 'degraded' | 'down'

export type AuthType = 'JWT' | 'API_KEY' | 'OAUTH2' | 'BASIC' | 'NONE'

export type TimeRange = '5m' | '15m' | '1h' | '6h' | '24h' | '7d' | '30d'

export interface PaginationParams {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface ApiResponse<T> {
  success: boolean
  data: T
  meta?: {
    requestId: string
    timestamp: string
    durationMs?: number
    pagination?: PaginationParams
  }
  error?: {
    code: string
    message: string
    details?: unknown
  }
}
