import { apiClient } from './client'
import { BackendService } from '../types/service.types'
import { Route } from '../types/route.types'
import { RequestLog } from '../types/log.types'
import { routesApi } from './routes.api'
import { logsApi } from './logs.api'

export interface ServiceDetailResponse {
  service: BackendService
  connectedRoutes: Route[]
  recentLogs: RequestLog[]
}

function mapService(s: any): BackendService {
  return {
    id: s.id,
    name: s.name,
    slug: s.slug,
    description: s.description || '',
    baseUrl: s.baseUrl || `http://${s.host || 'localhost'}:${s.port || 3000}`,
    port: s.port || 3000,
    status: (s.status === 'UP' ? 'healthy' : 'degraded') as any,
    version: s.version || '1.0.0',
    uptimePercent: 99.98,
    requestsCount24h: 180000,
    avgLatencyMs: 22,
    p95LatencyMs: 38,
    errorRatePercent: 0.2,
    lastHealthCheck: 'Just now',
    activeRoutesCount: 4,
    cpuUsagePercent: 12,
    memoryUsageMb: 140,
    healthHistory: [
      { timestamp: '12:00', status: 'healthy', latencyMs: 20, successRate: 99.9 },
      { timestamp: '15:00', status: 'healthy', latencyMs: 22, successRate: 99.8 },
      { timestamp: '18:00', status: 'healthy', latencyMs: 24, successRate: 99.9 },
      { timestamp: '21:00', status: 'healthy', latencyMs: 21, successRate: 100.0 },
    ],
    tags: ['Core Service', 'Tier 1'],
  }
}

export const servicesApi = {
  async getServices(): Promise<BackendService[]> {
    try {
      const response = await apiClient.get('/services')
      const list = response.data?.data || []
      return list.map(mapService)
    } catch (error) {
      console.error('Failed to fetch services from backend', error)
      return []
    }
  },

  async getServiceById(id: string): Promise<ServiceDetailResponse | undefined> {
    try {
      const [serviceRes, routes, logsRes] = await Promise.all([
        apiClient.get(`/services/${id}`),
        routesApi.getRoutes({ serviceId: id }),
        logsApi.getLogs({ serviceId: id, limit: 10 }),
      ])

      const service = serviceRes.data?.data ? mapService(serviceRes.data.data) : undefined
      if (!service) return undefined

      return {
        service,
        connectedRoutes: routes,
        recentLogs: logsRes.logs,
      }
    } catch (error) {
      console.error(`Failed to fetch service detail ${id}`, error)
      return undefined
    }
  },
}
