import { simulateDelay } from './client'
import {
  mockDashboardKpis,
  mockDashboardTrafficData,
  mockDashboardStatusDistribution,
  mockDashboardLatencyBreakdown,
  KpiCardData,
} from '../mocks/dashboard.mock'
import { mockRoutes } from '../mocks/routes.mock'
import { mockBackendServices } from '../mocks/services.mock'
import { mockAlertIncidents } from '../mocks/alerts.mock'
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
    const traffic = mockDashboardTrafficData[timeRange] || mockDashboardTrafficData['24h']
    return simulateDelay({
      kpis: mockDashboardKpis,
      trafficData: traffic,
      statusDistribution: mockDashboardStatusDistribution,
      latencyBreakdown: mockDashboardLatencyBreakdown,
      topRoutes: mockRoutes.slice(0, 5),
      servicesSummary: mockBackendServices,
      recentAlerts: mockAlertIncidents.slice(0, 3),
    })
  },
}
