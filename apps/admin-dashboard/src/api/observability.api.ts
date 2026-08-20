import { simulateDelay } from './client'
import { mockObservabilityTelemetry } from '../mocks/observability.mock'
import { ObservabilityTelemetry } from '../types/observability.types'

export const observabilityApi = {
  async getTelemetry(): Promise<ObservabilityTelemetry> {
    return simulateDelay(mockObservabilityTelemetry)
  },
}
