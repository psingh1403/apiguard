import { HealthStatus } from './common.types'

export interface PrometheusTarget {
  jobName: string
  endpoint: string
  state: 'UP' | 'DOWN'
  scrapeInterval: string
  lastScrapeTime: string
  lastScrapeDurationMs: number
  samplesScraped: number
}

export interface InfrastructureComponent {
  name: string
  role: string
  status: HealthStatus
  version: string
  uptimePercent: number
  nodesCount: number
  primaryHost: string
  cpuUsagePercent: number
  memoryUsageMb: number
  memoryTotalMb: number
  metrics?: Record<string, string | number>
}

export interface ObservabilityTelemetry {
  gatewayNodes: InfrastructureComponent
  redisCluster: InfrastructureComponent
  database: InfrastructureComponent
  messageQueue: InfrastructureComponent
  prometheusTargets: PrometheusTarget[]
  systemCpuTimeSeries: { timestamp: string; gatewayCpu: number; redisCpu: number; dbCpu: number }[]
  systemMemoryTimeSeries: { timestamp: string; gatewayMem: number; redisMem: number; dbMem: number }[]
  activeConnectionsTimeSeries: { timestamp: string; connections: number; eventLoopLagMs: number }[]
}
