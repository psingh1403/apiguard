import React, { useState, useEffect } from 'react'
import { Modal } from '../../components/ui/Modal'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Select } from '../../components/ui/Select'
import { Switch } from '../../components/ui/Switch'
import { CreateAlertRuleFormData, AlertSeverity, AlertOperator } from '../../types/alert.types'
import { BackendService } from '../../types/service.types'
import { alertsApi } from '../../api/alerts.api'
import { servicesApi } from '../../api/services.api'
import { useToast } from '../../hooks/useToast'
import { Bell, Plus } from 'lucide-react'

export interface CreateAlertModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function CreateAlertModal({ isOpen, onClose, onSuccess }: CreateAlertModalProps) {
  const { showToast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [services, setServices] = useState<BackendService[]>([])

  const [formData, setFormData] = useState<CreateAlertRuleFormData>({
    name: '',
    metric: 'gateway.requests.error_rate',
    operator: 'GREATER_THAN',
    threshold: 1.5,
    unit: '%',
    evaluationPeriod: '5m',
    severity: 'CRITICAL',
    serviceId: '',
    notificationChannels: ['Slack #ops-critical', 'PagerDuty On-Call'],
    enabled: true,
  })

  useEffect(() => {
    if (isOpen) {
      servicesApi.getServices().then((list) => setServices(list || []))
    }
  }, [isOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) {
      showToast('error', 'Validation Error', 'Alert rule name is required')
      return
    }

    setIsSubmitting(true)
    try {
      await alertsApi.createRule(formData)
      showToast('success', 'Alert Rule Created', `Monitoring rule "${formData.name}" deployed to Prometheus Alertmanager.`)
      onSuccess()
      onClose()
    } catch (err) {
      showToast('error', 'Creation Failed', 'Could not create alert rule.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Alert Rule"
      description="Deploy an anomaly detection rule evaluated against gateway metrics and Prometheus scrape buffers."
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Alert Name</label>
          <Input
            placeholder="e.g. Order Checkout Error Spike"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Target Metric</label>
            <Select
              value={formData.metric}
              onChange={(e) => setFormData({ ...formData, metric: e.target.value })}
            >
              <option value="gateway.requests.error_rate">5xx Error Rate (%)</option>
              <option value="gateway.latency.p99">P99 Latency (ms)</option>
              <option value="gateway.latency.p95">P95 Latency (ms)</option>
              <option value="service.health.status">Service Health State</option>
              <option value="ratelimit.blocks.count">Rate Limit Blocks (req/min)</option>
              <option value="redis.memory.used_percent">Redis Memory (%)</option>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Target Service (Optional)</label>
            <Select
              value={formData.serviceId || ''}
              onChange={(e) => setFormData({ ...formData, serviceId: e.target.value })}
            >
              <option value="">Entire Gateway Fleet</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Operator</label>
            <Select
              value={formData.operator}
              onChange={(e) => setFormData({ ...formData, operator: e.target.value as AlertOperator })}
            >
              <option value="GREATER_THAN">&gt; Greater than</option>
              <option value="LESS_THAN">&lt; Less than</option>
              <option value="EQUALS">= Equals</option>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Threshold</label>
            <Input
              type="number"
              value={formData.threshold}
              onChange={(e) => setFormData({ ...formData, threshold: Number(e.target.value) })}
              className="font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Evaluation Window</label>
            <Select
              value={formData.evaluationPeriod}
              onChange={(e) => setFormData({ ...formData, evaluationPeriod: e.target.value })}
            >
              <option value="1m">1 minute</option>
              <option value="5m">5 minutes</option>
              <option value="15m">15 minutes</option>
              <option value="1h">1 hour</option>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Severity Level</label>
            <Select
              value={formData.severity}
              onChange={(e) => setFormData({ ...formData, severity: e.target.value as AlertSeverity })}
            >
              <option value="CRITICAL">Critical (PagerDuty on-call wake)</option>
              <option value="WARNING">Warning (Slack notification)</option>
              <option value="INFO">Informational (Log only)</option>
            </Select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Notification Dispatch</label>
            <Input
              value={formData.notificationChannels.join(', ')}
              onChange={(e) => setFormData({ ...formData, notificationChannels: e.target.value.split(', ') })}
              placeholder="Slack #ops, PagerDuty, Email"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-border">
          <Switch
            checked={formData.enabled}
            onChange={(checked) => setFormData({ ...formData, enabled: checked })}
            label="Enable Alert Rule"
            description="Rule will immediately evaluate incoming scrape intervals."
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button size="sm" type="submit" isLoading={isSubmitting} leftIcon={<Plus className="w-4 h-4" />}>
            Deploy Alert Rule
          </Button>
        </div>
      </form>
    </Modal>
  )
}
