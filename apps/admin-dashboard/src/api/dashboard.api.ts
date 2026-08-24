import { apiClient } from './client'
import { KpiCardData, mockDashboardKpis } from '../mocks/dashboard.mock'
import { Route } from '../types/route.types'
import { BackendService } from '../types/service.types'
import { AlertIncident } from '../types/alert.types'

export interface DashboardOverviewResponse {
  kpis: Record<string, KpiCardData>
  trafficData: Array<{ time: string; total: number; success: number; clientErrors: number; serverErrors: number; latency: number }>
  statusDistribution: Array<{ name: string; value: number; percentage: number; color: string }>
  latencyBreakdown: Array<{ time: string; p50: number; p95: number; p99: number }>
  topRoutes: Route[]
  servicesSummary: BackendService[]
  recentAlerts: AlertIncident[]
}

export const dashboardApi = {
  async getOverview(timeRange = '24h'): Promise<DashboardOverviewResponse> {
    try {
      const response = await apiClient.get('/dashboard/overview', { params: { timeRange } })
      const data = response.data?.data
      if (data) {
        return {
          kpis: mockDashboardKpis,
          trafficData: data.trafficData || [],
          statusDistribution: data.statusDistribution || [],
          latencyBreakdown: data.latencyBreakdown || [],
          topRoutes: data.topRoutes || [],
          servicesSummary: data.servicesSummary || [],
          recentAlerts: data.recentAlerts || [],
        }
      }
    } catch (error) {
      console.error('Failed to fetch dashboard overview from backend', error)
    }

    return {
      kpis: mockDashboardKpis,
      trafficData: [],
      statusDistribution: [],
      latencyBreakdown: [],
      topRoutes: [],
      servicesSummary: [],
      recentAlerts: [],
    }
  },
}
