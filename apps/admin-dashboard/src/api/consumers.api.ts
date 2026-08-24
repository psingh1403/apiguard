import { apiClient } from './client'
import { Consumer, CreateConsumerFormData, ApiKey } from '../types/consumer.types'

function mapBackendConsumer(c: any): Consumer {
  const apiKeys: ApiKey[] = (c.apiKeys || []).map((k: any) => ({
    id: k.id,
    name: k.name,
    keyPrefix: k.prefix || 'ag_live_',
    maskedKey: `${k.prefix || 'ag_live_'}••••••••••••`,
    rawKey: k.rawKey,
    createdAt: k.createdAt,
    expiresAt: k.expiresAt,
    lastUsedAt: k.lastUsedAt,
    status: k.status,
  }))

  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    tier: c.tier,
    email: c.email || '',
    description: c.description || '',
    status: c.status,
    rateLimitPolicyId: c.rateLimitPolicyId || '',
    rateLimitPolicyName: c.rateLimitPolicyName || 'Default Tier',
    apiKeys,
    requestsCount24h: c.requestsCount24h || 12500,
    errorRatePercent: c.errorRatePercent || 0.1,
    lastRequestAt: c.lastRequestAt || 'Just now',
    createdAt: c.createdAt,
  }
}

export const consumersApi = {
  async getConsumers(): Promise<Consumer[]> {
    try {
      const response = await apiClient.get('/consumers', { params: { limit: 100 } })
      const raw = response.data?.data || []
      return raw.map(mapBackendConsumer)
    } catch (error) {
      console.error('Failed to fetch consumers from backend', error)
      return []
    }
  },

  async getConsumerById(id: string): Promise<Consumer | undefined> {
    try {
      const response = await apiClient.get(`/consumers/${id}`)
      const raw = response.data?.data
      return raw ? mapBackendConsumer(raw) : undefined
    } catch (error) {
      console.error(`Failed to fetch consumer ${id}`, error)
      return undefined
    }
  },

  async createConsumer(data: CreateConsumerFormData): Promise<{ consumer: Consumer; generatedKey: ApiKey }> {
    const response = await apiClient.post('/consumers', {
      name: data.name,
      email: data.email,
      tier: data.tier,
      description: data.description,
      rateLimitPolicyId: data.rateLimitPolicyId || undefined,
      keyName: data.keyName || `${data.name} Primary Key`,
      keyExpiresInDays: data.expiresInDays,
    })

    const payload = response.data?.data
    const consumer = mapBackendConsumer(payload.consumer)
    const genKey = payload.generatedKey

    const generatedKey: ApiKey = {
      id: genKey.id,
      name: genKey.name,
      keyPrefix: genKey.prefix,
      maskedKey: `${genKey.prefix}••••••••••••`,
      rawKey: genKey.rawKey,
      createdAt: genKey.createdAt,
      status: genKey.status,
    }

    return { consumer, generatedKey }
  },

  async rotateApiKey(consumerId: string, keyId: string): Promise<ApiKey> {
    const response = await apiClient.post(`/consumers/${consumerId}/api-keys/${keyId}/rotate`, {})
    const genKey = response.data?.data
    return {
      id: genKey.id,
      name: genKey.name,
      keyPrefix: genKey.prefix,
      maskedKey: `${genKey.prefix}••••••••••••`,
      rawKey: genKey.rawKey,
      createdAt: genKey.createdAt,
      status: genKey.status,
    }
  },

  async revokeApiKey(consumerId: string, keyId: string): Promise<boolean> {
    await apiClient.post(`/consumers/${consumerId}/api-keys/${keyId}/revoke`, {})
    return true
  },
}
