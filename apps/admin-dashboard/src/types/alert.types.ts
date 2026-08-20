export type AlertSeverity = 'CRITICAL' | 'WARNING' | 'INFO'

export type AlertStatus = 'FIRING' | 'ACKNOWLEDGED' | 'RESOLVED'

export type AlertOperator = 'GREATER_THAN' | 'LESS_THAN' | 'EQUALS'

export interface AlertRule {
  id: string
  name: string
  metric: string
  operator: AlertOperator
  threshold: number
  unit: string
  evaluationPeriod: string // e.g. "5m", "15m"
  severity: AlertSeverity
  serviceId?: string
  serviceName?: string
  notificationChannels: string[] // e.g. ["Slack #alerts", "PagerDuty", "Email"]
  enabled: boolean
  createdAt: string
  updatedAt: string
}

export interface AlertIncident {
  id: string
  ruleId: string
  title: string
  condition: string
  currentValue: string
  severity: AlertSeverity
  status: AlertStatus
  serviceName: string
  triggeredAt: string
  acknowledgedAt?: string
  resolvedAt?: string
  acknowledgedBy?: string
  description: string
}

export interface CreateAlertRuleFormData {
  name: string
  metric: string
  operator: AlertOperator
  threshold: number
  unit: string
  evaluationPeriod: string
  severity: AlertSeverity
  serviceId?: string
  notificationChannels: string[]
  enabled: boolean
}
