import { simulateDelay } from './client'
import { mockRateLimitPolicies, mockRateLimitViolations } from '../mocks/rateLimits.mock'
import { RateLimitPolicy, RateLimitViolation, RateLimitFormData } from '../types/rateLimit.types'

let policiesState = [...mockRateLimitPolicies]

export const rateLimitsApi = {
  async getPolicies(): Promise<RateLimitPolicy[]> {
    return simulateDelay(policiesState)
  },

  async getViolations(): Promise<RateLimitViolation[]> {
    return simulateDelay(mockRateLimitViolations)
  },

  async createPolicy(data: RateLimitFormData): Promise<RateLimitPolicy> {
    const windowSec = data.window === 'SECOND' ? 1 : data.window === 'MINUTE' ? 60 : data.window === 'HOUR' ? 3600 : 86400
    const newPolicy: RateLimitPolicy = {
      id: `pol-${Date.now()}`,
      name: data.name,
      description: data.description,
      scope: data.scope,
      limit: Number(data.limit),
      window: data.window,
      windowSeconds: windowSec,
      burstLimit: Number(data.burstLimit),
      action: data.action,
      statusCode: Number(data.statusCode),
      errorMessage: data.errorMessage,
      enabled: data.enabled,
      evaluatedRequests24h: 0,
      blockedRequests24h: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    policiesState = [newPolicy, ...policiesState]
    return simulateDelay(newPolicy)
  },

  async togglePolicy(id: string, enabled: boolean): Promise<RateLimitPolicy> {
    const idx = policiesState.findIndex((p) => p.id === id)
    if (idx === -1) throw new Error('Policy not found')
    policiesState[idx] = {
      ...policiesState[idx],
      enabled,
      updatedAt: new Date().toISOString(),
    }
    return simulateDelay(policiesState[idx])
  },

  async deletePolicy(id: string): Promise<boolean> {
    policiesState = policiesState.filter((p) => p.id !== id)
    return simulateDelay(true)
  },
}
