import { simulateDelay } from './client'
import { mockConsumers } from '../mocks/consumers.mock'
import { Consumer, CreateConsumerFormData, ApiKey } from '../types/consumer.types'

let consumersState = [...mockConsumers]

export const consumersApi = {
  async getConsumers(): Promise<Consumer[]> {
    return simulateDelay(consumersState)
  },

  async getConsumerById(id: string): Promise<Consumer | undefined> {
    const consumer = consumersState.find((c) => c.id === id)
    return simulateDelay(consumer)
  },

  async createConsumer(data: CreateConsumerFormData): Promise<{ consumer: Consumer; generatedKey: ApiKey }> {
    const randomHex = Math.random().toString(36).substring(2, 12) + Math.random().toString(36).substring(2, 12)
    const rawKey = `ag_live_${randomHex}`
    const maskedKey = `ag_live_••••••••••${rawKey.slice(-4)}`

    const newKey: ApiKey = {
      id: `key-${Date.now()}`,
      name: data.keyName || 'Default Primary Key',
      keyPrefix: 'ag_live_',
      maskedKey,
      rawKey,
      createdAt: new Date().toISOString(),
      status: 'ACTIVE',
    }

    const newConsumer: Consumer = {
      id: `csm-${Date.now()}`,
      name: data.name,
      slug: data.name.toLowerCase().replace(/\s+/g, '-'),
      tier: data.tier,
      email: data.email,
      description: data.description,
      status: 'ACTIVE',
      rateLimitPolicyId: data.rateLimitPolicyId,
      rateLimitPolicyName: 'Assigned Tier Policy',
      apiKeys: [newKey],
      requestsCount24h: 0,
      errorRatePercent: 0.0,
      lastRequestAt: 'Never',
      createdAt: new Date().toISOString(),
    }

    consumersState = [newConsumer, ...consumersState]
    return simulateDelay({ consumer: newConsumer, generatedKey: newKey })
  },

  async rotateApiKey(consumerId: string, keyId: string): Promise<ApiKey> {
    const consumer = consumersState.find((c) => c.id === consumerId)
    if (!consumer) throw new Error('Consumer not found')

    const randomHex = Math.random().toString(36).substring(2, 12) + Math.random().toString(36).substring(2, 12)
    const rawKey = `ag_live_${randomHex}`
    const maskedKey = `ag_live_••••••••••${rawKey.slice(-4)}`

    const newKey: ApiKey = {
      id: `key-${Date.now()}`,
      name: `Rotated Key (${new Date().toLocaleDateString()})`,
      keyPrefix: 'ag_live_',
      maskedKey,
      rawKey,
      createdAt: new Date().toISOString(),
      status: 'ACTIVE',
    }

    // Revoke old key
    consumer.apiKeys = consumer.apiKeys.map((k) => (k.id === keyId ? { ...k, status: 'REVOKED' } : k))
    consumer.apiKeys.unshift(newKey)

    return simulateDelay(newKey)
  },

  async revokeApiKey(consumerId: string, keyId: string): Promise<boolean> {
    const consumer = consumersState.find((c) => c.id === consumerId)
    if (!consumer) throw new Error('Consumer not found')
    consumer.apiKeys = consumer.apiKeys.map((k) => (k.id === keyId ? { ...k, status: 'REVOKED' } : k))
    return simulateDelay(true)
  },
}
