import { apiClient } from './client'
import { Route, RouteFormData } from '../types/route.types'

export const routesApi = {
  async getRoutes(filter?: { search?: string; method?: string; serviceId?: string; authType?: string; enabled?: boolean }): Promise<Route[]> {
    try {
      const response = await apiClient.get('/routes', {
        params: {
          search: filter?.search,
          method: filter?.method !== 'ALL' ? filter?.method : undefined,
          serviceId: filter?.serviceId !== 'ALL' ? filter?.serviceId : undefined,
          authType: filter?.authType !== 'ALL' ? filter?.authType : undefined,
          enabled: filter?.enabled,
          limit: 100,
        },
      })
      return response.data?.data || []
    } catch (error) {
      console.error('Failed to fetch routes from backend', error)
      return []
    }
  },

  async getRouteById(id: string): Promise<Route | undefined> {
    try {
      const response = await apiClient.get(`/routes/${id}`)
      return response.data?.data
    } catch (error) {
      console.error(`Failed to fetch route ${id}`, error)
      return undefined
    }
  },

  async createRoute(data: RouteFormData): Promise<Route> {
    const response = await apiClient.post('/routes', {
      name: data.name,
      path: data.path,
      method: data.method,
      serviceId: data.serviceId,
      targetUrl: data.targetUrl,
      authType: data.authType,
      rateLimitPolicyId: data.rateLimitPolicyId || undefined,
      timeoutMs: Number(data.timeoutMs) || 5000,
      retryCount: Number(data.retryCount) || 2,
      corsEnabled: data.corsEnabled,
      enabled: data.enabled,
    })
    return response.data?.data
  },

  async updateRoute(id: string, data: Partial<RouteFormData>): Promise<Route> {
    const response = await apiClient.patch(`/routes/${id}`, {
      ...data,
      timeoutMs: data.timeoutMs ? Number(data.timeoutMs) : undefined,
      retryCount: data.retryCount !== undefined ? Number(data.retryCount) : undefined,
    })
    return response.data?.data
  },

  async toggleRoute(id: string, enabled: boolean): Promise<Route> {
    const response = await apiClient.patch(`/routes/${id}/status`, { enabled })
    return response.data?.data
  },

  async deleteRoute(id: string): Promise<boolean> {
    await apiClient.delete(`/routes/${id}`)
    return true
  },
}
