import { simulateDelay } from './client'
import { mockBackendServices } from '../mocks/services.mock'
import { mockRoutes } from '../mocks/routes.mock'
import { mockRequestLogs } from '../mocks/logs.mock'
import { BackendService } from '../types/service.types'
import { Route } from '../types/route.types'
import { RequestLog } from '../types/log.types'

export interface ServiceDetailResponse {
  service: BackendService
  connectedRoutes: Route[]
  recentLogs: RequestLog[]
}

export const servicesApi = {
  async getServices(): Promise<BackendService[]> {
    return simulateDelay(mockBackendServices)
  },

  async getServiceById(id: string): Promise<ServiceDetailResponse | undefined> {
    const service = mockBackendServices.find((s) => s.id === id)
    if (!service) return undefined
    const connectedRoutes = mockRoutes.filter((r) => r.serviceId === id)
    const recentLogs = mockRequestLogs.filter((l) => l.serviceId === id)
    return simulateDelay({
      service,
      connectedRoutes,
      recentLogs,
    })
  },
}
