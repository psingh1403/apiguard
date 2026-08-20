export interface TrafficTimeSeriesPoint {
  timestamp: string
  totalRequests: number
  successRequests: number
  clientErrorRequests: number
  serverErrorRequests: number
  rateLimitedRequests: number
  avgLatencyMs: number
}

export interface LatencyPercentilePoint {
  timestamp: string
  p50: number
  p90: number
  p95: number
  p99: number
}

export interface HttpStatusDistribution {
  statusGroup: '2xx Success' | '3xx Redirect' | '4xx Client Error' | '5xx Server Error'
  count: number
  percentage: number
  color: string
}

export interface ServiceTrafficVolume {
  serviceId: string
  serviceName: string
  requestsCount: number
  errorCount: number
  percentage: number
  avgLatencyMs: number
}

export interface EndpointTrafficVolume {
  routePath: string
  method: string
  requestsCount: number
  avgLatencyMs: number
  errorRatePercent: number
}

export interface TopConsumerVolume {
  consumerId: string
  consumerName: string
  requestsCount: number
  percentage: number
  blockedCount: number
}

export interface AnalyticsFilterParams {
  timeRange: string
  serviceId?: string
  routePath?: string
  method?: string
  statusCode?: string
  consumerId?: string
  environment?: string
}

export interface AnalyticsSummary {
  totalRequests: number
  requestsPerSecond: number
  successRatePercent: number
  errorRatePercent: number
  avgLatencyMs: number
  p95LatencyMs: number
  p99LatencyMs: number
  rateLimitedCount: number
  timeSeries: TrafficTimeSeriesPoint[]
  latencyPercentiles: LatencyPercentilePoint[]
  statusDistribution: HttpStatusDistribution[]
  serviceVolumes: ServiceTrafficVolume[]
  endpointVolumes: EndpointTrafficVolume[]
  topConsumers: TopConsumerVolume[]
}
