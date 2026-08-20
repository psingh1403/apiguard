export type SecuritySeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'

export type SecurityEventType =
  | 'INVALID_JWT'
  | 'EXPIRED_TOKEN'
  | 'INVALID_API_KEY'
  | 'UNAUTHORIZED_ENDPOINT'
  | 'BRUTE_FORCE_ATTEMPT'
  | 'RATE_LIMIT_VIOLATION'
  | 'SUSPICIOUS_PAYLOAD'
  | 'CORS_VIOLATION'

export interface SecurityEvent {
  id: string
  eventName: string
  eventType: SecurityEventType
  severity: SecuritySeverity
  sourceIp: string
  consumerName?: string
  targetRoute: string
  method: string
  timestamp: string
  status: 'BLOCKED' | 'FLAGGED' | 'INVESTIGATING' | 'RESOLVED'
  details: string
  userAgent?: string
  geoCountry?: string
  geoCity?: string
}

export interface SecurityKPIs {
  totalAuthRequests24h: number
  failedAuthRequests24h: number
  failedAuthPercent: number
  invalidJwtCount: number
  expiredTokenCount: number
  invalidApiKeyCount: number
  blockedThreatsCount: number
}
