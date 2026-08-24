import { apiClient } from './client'
import { AlertRule, AlertIncident, CreateAlertRuleFormData } from '../types/alert.types'

function mapRule(r: any): AlertRule {
  let op: any = 'GREATER_THAN'
  if (r.operator === '<' || r.operator === '<=' || r.operator === 'LESS_THAN') op = 'LESS_THAN'
  else if (r.operator === '==' || r.operator === '!=' || r.operator === 'EQUALS') op = 'EQUALS'

  let sev: any = 'WARNING'
  if (r.severity === 'CRITICAL') sev = 'CRITICAL'
  else if (r.severity === 'INFO' || r.severity === 'LOW') sev = 'INFO'

  return {
    id: r.id,
    name: r.name,
    metric: r.metric,
    operator: op,
    threshold: Number(r.threshold),
    unit: r.unit || 'units',
    evaluationPeriod: r.evaluationPeriod || '5m',
    severity: sev,
    serviceId: r.serviceId,
    serviceName: r.serviceId === 'api-gateway' ? 'API Gateway' : r.serviceId === 'order-service' ? 'Order Service' : 'Platform Wide',
    notificationChannels: r.notificationChannels || ['Email'],
    enabled: r.enabled,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }
}

function mapIncident(i: any): AlertIncident {
  let sev: any = 'WARNING'
  if (i.severity === 'CRITICAL') sev = 'CRITICAL'
  else if (i.severity === 'INFO' || i.severity === 'LOW') sev = 'INFO'

  return {
    id: i.id,
    ruleId: i.ruleId || 'rule-1',
    title: i.title,
    condition: i.message,
    currentValue: '12.4%',
    severity: sev,
    status: i.status || 'FIRING',
    serviceName: i.service || 'API Gateway',
    triggeredAt: i.firedAt || new Date().toISOString(),
    acknowledgedAt: i.acknowledgedAt,
    resolvedAt: i.resolvedAt,
    acknowledgedBy: i.acknowledgedBy,
    description: i.message,
  }
}

export const alertsApi = {
  async getAlerts(): Promise<{ rules: AlertRule[]; incidents: AlertIncident[] }> {
    try {
      const response = await apiClient.get('/alerts')
      const raw = response.data?.data
      if (raw) {
        return {
          rules: (raw.rules || []).map(mapRule),
          incidents: (raw.incidents || []).map(mapIncident),
        }
      }
    } catch (error) {
      console.error('Failed to fetch alerts from backend', error)
    }

    return { rules: [], incidents: [] }
  },

  async createRule(data: CreateAlertRuleFormData): Promise<AlertRule> {
    const response = await apiClient.post('/alerts/rules', {
      name: data.name,
      metric: data.metric,
      operator: data.operator === 'GREATER_THAN' ? '>=' : data.operator === 'LESS_THAN' ? '<=' : '==',
      threshold: Number(data.threshold),
      unit: data.unit,
      evaluationPeriod: data.evaluationPeriod,
      severity: data.severity,
      serviceId: data.serviceId || 'all',
      notificationChannels: data.notificationChannels,
      enabled: data.enabled,
    })
    return mapRule(response.data?.data)
  },

  async acknowledgeIncident(incidentId: string, user = 'admin@apiguard.dev'): Promise<AlertIncident> {
    const response = await apiClient.patch(`/alerts/incidents/${incidentId}/ack`, { user })
    return mapIncident(response.data?.data)
  },

  async resolveIncident(incidentId: string, user = 'admin@apiguard.dev'): Promise<AlertIncident> {
    const response = await apiClient.patch(`/alerts/incidents/${incidentId}/resolve`, { user })
    return mapIncident(response.data?.data)
  },
}
