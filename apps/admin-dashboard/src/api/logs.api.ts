import { apiClient } from './client'
import { RequestLog, LogFilterParams } from '../types/log.types'

export interface LogsResponse {
  logs: RequestLog[]
  total: number
  page: number
  limit: number
}

function mapLogItem(l: any): RequestLog {
  return {
    id: l.id || `log-${Math.random().toString(36).substring(7)}`,
    timestamp: l.timestamp || new Date().toISOString(),
    method: l.method || 'GET',
    path: l.path || '/api/v1',
    statusCode: Number(l.statusCode) || 200,
    latencyMs: Number(l.latencyMs) || 15,
    serviceId: l.serviceId || 'api-gateway',
    serviceName: l.serviceName || 'API Gateway',
    consumerId: l.consumerId,
    consumerName: l.consumerName || 'Enterprise Consumer',
    traceId: l.traceId || 'trace_default',
    spanId: l.spanId || 'span_01',
    requestId: l.requestId || l.id || 'req_default',
    correlationId: l.correlationId || 'corr_default',
    clientIp: l.clientIp || '127.0.0.1',
    userAgent: l.userAgent || 'Mozilla/5.0 APIGuardClient',
    requestHeaders: l.requestHeaders || { 'content-type': 'application/json' },
    responseHeaders: l.responseHeaders || { 'content-type': 'application/json' },
    timingBreakdown: {
      authMs: 2,
      rateLimitMs: 1,
      routingMs: 2,
      backendMs: Math.max(1, (Number(l.latencyMs) || 15) - 5),
      totalMs: Number(l.latencyMs) || 15,
    },
    retryCount: 0,
    rateLimited: Number(l.statusCode) === 429,
    errorMessage: l.errorMessage,
  }
}

export const logsApi = {
  async getLogs(params?: Partial<LogFilterParams>): Promise<LogsResponse> {
    try {
      const response = await apiClient.get('/logs', {
        params: {
          search: params?.search,
          method: params?.method !== 'ALL' ? params?.method : undefined,
          statusCode: params?.statusCode !== 'ALL' ? params?.statusCode : undefined,
          serviceId: params?.serviceId !== 'ALL' ? params?.serviceId : undefined,
          page: params?.page || 1,
          limit: params?.limit || 10,
        },
      })

      const rawItems = response.data?.data || []
      const meta = response.data?.meta || {}

      return {
        logs: rawItems.map(mapLogItem),
        total: meta.total || rawItems.length,
        page: params?.page || 1,
        limit: params?.limit || 10,
      }
    } catch (error) {
      console.error('Failed to fetch logs from backend', error)
      return {
        logs: [],
        total: 0,
        page: 1,
        limit: 10,
      }
    }
  },

  async getLogById(id: string): Promise<RequestLog | undefined> {
    try {
      const response = await apiClient.get(`/logs/${id}`)
      const raw = response.data?.data
      return raw ? mapLogItem(raw) : undefined
    } catch (error) {
      console.error(`Failed to fetch log ${id}`, error)
      return undefined
    }
  },
}
