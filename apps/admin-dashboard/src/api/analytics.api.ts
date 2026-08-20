import { simulateDelay } from './client'
import { mockAnalyticsData } from '../mocks/analytics.mock'
import { AnalyticsSummary, AnalyticsFilterParams } from '../types/analytics.types'

export const analyticsApi = {
  async getAnalytics(params?: AnalyticsFilterParams): Promise<AnalyticsSummary> {
    // Return full analytics payload with simulated delay
    return simulateDelay({
      ...mockAnalyticsData,
    })
  },
}
