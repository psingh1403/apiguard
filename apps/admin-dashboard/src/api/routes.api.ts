import { simulateDelay } from './client'
import { mockRoutes } from '../mocks/routes.mock'
import { Route, RouteFormData } from '../types/route.types'

let routesState = [...mockRoutes]

export const routesApi = {
  async getRoutes(filter?: { search?: string; method?: string; serviceId?: string; authType?: string; enabled?: boolean }): Promise<Route[]> {
    let result = [...routesState]
    if (filter?.search) {
      const q = filter.search.toLowerCase()
      result = result.filter((r) => r.path.toLowerCase().includes(q) || r.name.toLowerCase().includes(q) || r.serviceName.toLowerCase().includes(q))
    }
    if (filter?.method && filter.method !== 'ALL') {
      result = result.filter((r) => r.method === filter.method)
    }
    if (filter?.serviceId && filter.serviceId !== 'ALL') {
      result = result.filter((r) => r.serviceId === filter.serviceId)
    }
    if (filter?.authType && filter.authType !== 'ALL') {
      result = result.filter((r) => r.authType === filter.authType)
    }
    if (filter?.enabled !== undefined) {
      result = result.filter((r) => r.enabled === filter.enabled)
    }
    return simulateDelay(result)
  },

  async getRouteById(id: string): Promise<Route | undefined> {
    const route = routesState.find((r) => r.id === id)
    return simulateDelay(route)
  },

  async createRoute(data: RouteFormData): Promise<Route> {
    const newRoute: Route = {
      id: `rt-${Date.now()}`,
      name: data.name,
      path: data.path,
      method: data.method,
      serviceId: data.serviceId,
      serviceName: data.serviceId === 'srv-user' ? 'User Service' : data.serviceId === 'srv-product' ? 'Product Service' : 'Order Service',
      targetUrl: data.targetUrl,
      authType: data.authType,
      rateLimitPolicyId: data.rateLimitPolicyId,
      rateLimitPolicyName: data.rateLimitPolicyId ? 'Assigned Policy' : undefined,
      rateLimitFormatted: '500 / min',
      timeoutMs: data.timeoutMs,
      retryCount: data.retryCount,
      corsEnabled: data.corsEnabled,
      enabled: data.enabled,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      requestsCount24h: 0,
      avgLatencyMs: 0,
      errorRatePercent: 0.0,
      plugins: [
        { id: 'p1', name: 'W3C Trace Context Propagation', enabled: true },
      ],
    }
    routesState = [newRoute, ...routesState]
    return simulateDelay(newRoute)
  },

  async updateRoute(id: string, data: Partial<RouteFormData>): Promise<Route> {
    const idx = routesState.findIndex((r) => r.id === id)
    if (idx === -1) throw new Error('Route not found')
    routesState[idx] = {
      ...routesState[idx],
      ...data,
      updatedAt: new Date().toISOString(),
    }
    return simulateDelay(routesState[idx])
  },

  async toggleRoute(id: string, enabled: boolean): Promise<Route> {
    const idx = routesState.findIndex((r) => r.id === id)
    if (idx === -1) throw new Error('Route not found')
    routesState[idx] = {
      ...routesState[idx],
      enabled,
      updatedAt: new Date().toISOString(),
    }
    return simulateDelay(routesState[idx])
  },

  async deleteRoute(id: string): Promise<boolean> {
    routesState = routesState.filter((r) => r.id !== id)
    return simulateDelay(true)
  },
}
