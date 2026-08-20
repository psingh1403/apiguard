import { simulateDelay } from './client'
import { mockAlertRules, mockAlertIncidents } from '../mocks/alerts.mock'
import { AlertRule, AlertIncident, CreateAlertRuleFormData } from '../types/alert.types'

let rulesState = [...mockAlertRules]
let incidentsState = [...mockAlertIncidents]

export const alertsApi = {
  async getAlerts(): Promise<{ rules: AlertRule[]; incidents: AlertIncident[] }> {
    return simulateDelay({
      rules: rulesState,
      incidents: incidentsState,
    })
  },

  async createRule(data: CreateAlertRuleFormData): Promise<AlertRule> {
    const newRule: AlertRule = {
      id: `rule-${Date.now()}`,
      name: data.name,
      metric: data.metric,
      operator: data.operator,
      threshold: Number(data.threshold),
      unit: data.unit || 'units',
      evaluationPeriod: data.evaluationPeriod,
      severity: data.severity,
      serviceId: data.serviceId,
      notificationChannels: data.notificationChannels,
      enabled: data.enabled,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    rulesState = [newRule, ...rulesState]
    return simulateDelay(newRule)
  },

  async acknowledgeIncident(incidentId: string, user = 'admin@apiguard.dev'): Promise<AlertIncident> {
    const idx = incidentsState.findIndex((i) => i.id === incidentId)
    if (idx === -1) throw new Error('Incident not found')
    incidentsState = incidentsState.map((inc, i) =>
      i === idx
        ? { ...inc, status: 'ACKNOWLEDGED' as const, acknowledgedAt: 'Just now', acknowledgedBy: user }
        : inc
    )
    return simulateDelay(incidentsState[idx])
  },

  async resolveIncident(incidentId: string, user = 'admin@apiguard.dev'): Promise<AlertIncident> {
    const idx = incidentsState.findIndex((i) => i.id === incidentId)
    if (idx === -1) throw new Error('Incident not found')
    incidentsState = incidentsState.map((inc, i) =>
      i === idx
        ? { ...inc, status: 'RESOLVED' as const, resolvedAt: 'Just now', acknowledgedBy: user }
        : inc
    )
    return simulateDelay(incidentsState[idx])
  },
}
