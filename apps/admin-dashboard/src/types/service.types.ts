import { HealthStatus } from './common.types'

export interface ServiceHealthHistoryPoint {
  timestamp: string
  status: HealthStatus
  latencyMs: number
  successRate: number
}

export interface BackendService {
  id: string
  name: string
  slug: string
  description: string
  baseUrl: string
  port: number
  status: HealthStatus
  version: string
  uptimePercent: number
  requestsCount24h: number
  avgLatencyMs: number
  p95LatencyMs: number
  errorRatePercent: number
  lastHealthCheck: string
  activeRoutesCount: number
  cpuUsagePercent: number
  memoryUsageMb: number
  healthHistory: ServiceHealthHistoryPoint[]
  tags: string[]
}
