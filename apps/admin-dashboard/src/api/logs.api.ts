import { simulateDelay } from './client'
import { mockRequestLogs } from '../mocks/logs.mock'
import { RequestLog, LogFilterParams } from '../types/log.types'

export interface LogsResponse {
  logs: RequestLog[]
  total: number
  page: number
  limit: number
}

export const logsApi = {
  async getLogs(params?: Partial<LogFilterParams>): Promise<LogsResponse> {
    let result = [...mockRequestLogs]
    if (params?.search) {
      const q = params.search.toLowerCase()
      result = result.filter(
        (l) =>
          l.path.toLowerCase().includes(q) ||
          l.traceId.toLowerCase().includes(q) ||
          l.requestId.toLowerCase().includes(q) ||
          l.clientIp.includes(q)
      )
    }
    if (params?.method && params.method !== 'ALL') {
      result = result.filter((l) => l.method === params.method)
    }
    if (params?.statusCode && params.statusCode !== 'ALL') {
      if (params.statusCode === '2xx') result = result.filter((l) => l.statusCode >= 200 && l.statusCode < 300)
      else if (params.statusCode === '4xx') result = result.filter((l) => l.statusCode >= 400 && l.statusCode < 500)
      else if (params.statusCode === '5xx') result = result.filter((l) => l.statusCode >= 500)
    }
    if (params?.serviceId && params.serviceId !== 'ALL') {
      result = result.filter((l) => l.serviceId === params.serviceId)
    }

    return simulateDelay({
      logs: result,
      total: result.length,
      page: params?.page || 1,
      limit: params?.limit || 10,
    })
  },

  async getLogById(id: string): Promise<RequestLog | undefined> {
    const log = mockRequestLogs.find((l) => l.id === id || l.traceId === id)
    return simulateDelay(log)
  },
}
