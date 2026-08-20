export type ConsumerTier = 'ENTERPRISE' | 'PRO' | 'STARTER' | 'INTERNAL'

export interface ApiKey {
  id: string
  name: string
  keyPrefix: string
  maskedKey: string
  rawKey?: string // Only present immediately after creation
  createdAt: string
  expiresAt?: string
  lastUsedAt?: string
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED'
}

export interface Consumer {
  id: string
  name: string
  slug: string
  tier: ConsumerTier
  email: string
  description: string
  status: 'ACTIVE' | 'SUSPENDED' | 'DISABLED'
  rateLimitPolicyId: string
  rateLimitPolicyName: string
  apiKeys: ApiKey[]
  requestsCount24h: number
  errorRatePercent: number
  lastRequestAt: string
  createdAt: string
  allowedIps?: string[]
}

export interface CreateConsumerFormData {
  name: string
  tier: ConsumerTier
  email: string
  description: string
  rateLimitPolicyId: string
  keyName: string
  expiresInDays?: number
}
