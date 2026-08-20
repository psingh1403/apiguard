export type RateLimitScope = 'IP' | 'USER' | 'API_KEY' | 'ROUTE' | 'GLOBAL'

export type RateLimitWindow = 'SECOND' | 'MINUTE' | 'HOUR' | 'DAY'

export type RateLimitAction = 'REJECT' | 'QUEUE'

export interface RateLimitPolicy {
  id: string
  name: string
  description: string
  scope: RateLimitScope
  limit: number
  window: RateLimitWindow
  windowSeconds: number
  burstLimit: number
  action: RateLimitAction
  statusCode: number
  errorMessage: string
  enabled: boolean
  evaluatedRequests24h: number
  blockedRequests24h: number
  createdAt: string
  updatedAt: string
}

export interface RateLimitViolation {
  id: string
  policyId: string
  policyName: string
  scope: RateLimitScope
  identifier: string // IP or API Key or User ID
  routePath: string
  timestamp: string
  attemptedRate: string
}

export interface RateLimitFormData {
  name: string
  description: string
  scope: RateLimitScope
  limit: number
  window: RateLimitWindow
  burstLimit: number
  action: RateLimitAction
  statusCode: number
  errorMessage: string
  enabled: boolean
}
