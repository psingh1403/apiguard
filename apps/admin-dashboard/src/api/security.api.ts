import { simulateDelay } from './client'
import { mockSecurityKPIs, mockSecurityEvents } from '../mocks/security.mock'
import { SecurityEvent, SecurityKPIs } from '../types/security.types'

export interface SecurityDataResponse {
  kpis: SecurityKPIs
  events: SecurityEvent[]
}

export const securityApi = {
  async getSecurityData(): Promise<SecurityDataResponse> {
    return simulateDelay({
      kpis: mockSecurityKPIs,
      events: mockSecurityEvents,
    })
  },
}
