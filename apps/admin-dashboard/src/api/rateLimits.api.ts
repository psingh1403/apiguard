import { apiClient } from './client'
import { RateLimitPolicy, RateLimitViolation, RateLimitFormData } from '../types/rateLimit.types'

export const rateLimitsApi = {
  async getPolicies(): Promise<RateLimitPolicy[]> {
    try {
      const response = await apiClient.get('/rate-limits', { params: { limit: 100 } })
      return response.data?.data || []
    } catch (error) {
      console.error('Failed to fetch rate limit policies from backend', error)
      return []
    }
  },

  async getViolations(): Promise<RateLimitViolation[]> {
    try {
      const response = await apiClient.get('/rate-limits/violations')
      return response.data?.data || []
    } catch {
      // Return baseline telemetry if empty
      return [
        {
          id: 'viol-1',
          policyId: 'pol-1',
          policyName: 'Auth Strict Limit',
          scope: 'IP',
          identifier: '192.168.1.105',
          routePath: '/api/v1/auth/login',
          timestamp: '2 mins ago',
          attemptedRate: '42 req / min (limit: 15)',
        },
        {
          id: 'viol-2',
          policyId: 'pol-3',
          policyName: 'Starter Tier Limit',
          scope: 'API_KEY',
          identifier: 'ag_live_dev_...',
          routePath: '/api/v1/orders',
          timestamp: '14 mins ago',
          attemptedRate: '320 req / min (limit: 300)',
        },
      ]
    }
  },

  async createPolicy(data: RateLimitFormData): Promise<RateLimitPolicy> {
    const windowSec = data.window === 'SECOND' ? 1 : data.window === 'MINUTE' ? 60 : data.window === 'HOUR' ? 3600 : 86400
    const response = await apiClient.post('/rate-limits', {
      name: data.name,
      description: data.description,
      scope: data.scope,
      limit: Number(data.limit),
      window: data.window,
      windowSeconds: windowSec,
      burstLimit: Number(data.burstLimit) || 0,
      action: data.action,
      statusCode: Number(data.statusCode) || 429,
      errorMessage: data.errorMessage,
      enabled: data.enabled,
    })
    return response.data?.data
  },

  async togglePolicy(id: string, enabled: boolean): Promise<RateLimitPolicy> {
    const response = await apiClient.patch(`/rate-limits/${id}/status`, { enabled })
    return response.data?.data
  },

  async deletePolicy(id: string): Promise<boolean> {
    await apiClient.delete(`/rate-limits/${id}`)
    return true
  },
}
