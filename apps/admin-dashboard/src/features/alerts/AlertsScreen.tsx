import React, { useState, useEffect } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardContent, KpiCard } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Tabs } from '../../components/ui/Tabs'
import { CreateAlertModal } from './CreateAlertModal'
import { AlertRule, AlertIncident } from '../../types/alert.types'
import { alertsApi } from '../../api/alerts.api'
import { Bell, Plus, AlertCircle, AlertTriangle, CheckCircle2, ShieldCheck, Check, Power, RefreshCw } from 'lucide-react'
import { useToast } from '../../hooks/useToast'

export function AlertsScreen() {
  const { showToast } = useToast()
  const [rules, setRules] = useState<AlertRule[]>([])
  const [incidents, setIncidents] = useState<AlertIncident[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('incidents')
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  const loadData = async () => {
    setIsLoading(true)
    try {
      const res = await alertsApi.getAlerts()
      setRules(res.rules)
      setIncidents(res.incidents)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleAck = async (id: string) => {
    await alertsApi.acknowledgeIncident(id)
    showToast('info', 'Incident Acknowledged', 'Incident marked as acknowledged by operator.')
    loadData()
  }

  const handleResolve = async (id: string) => {
    await alertsApi.resolveIncident(id)
    showToast('success', 'Incident Resolved', 'Alert status moved to Resolved.')
    loadData()
  }

  const firingCount = incidents.filter((i) => i.status === 'FIRING').length
  const ackCount = incidents.filter((i) => i.status === 'ACKNOWLEDGED').length
  const resolvedCount = incidents.filter((i) => i.status === 'RESOLVED').length

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Incident Alerts & Rules"
        description="Manage Prometheus Alertmanager triggers, PagerDuty on-call routing, and SLA violation notices."
        badge={
          <span
            className={`text-xs font-mono px-2 py-0.5 rounded-full border ${
              firingCount > 0
                ? 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
            }`}
          >
            {firingCount} Firing Alerts
          </span>
        }
        actions={
          <Button size="sm" onClick={() => setIsCreateOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
            Create Alert Rule
          </Button>
        }
      />

      {/* Top 4 Alert KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Firing Incidents"
          value={firingCount}
          comparisonLabel="Needs operator attention"
          icon={<AlertCircle className="w-4 h-4 text-rose-500" />}
        />
        <KpiCard
          title="Acknowledged"
          value={ackCount}
          comparisonLabel="Under active investigation"
          icon={<AlertTriangle className="w-4 h-4 text-amber-500" />}
        />
        <KpiCard
          title="Resolved Today"
          value={resolvedCount}
          comparisonLabel="Normalized metrics"
          icon={<CheckCircle2 className="w-4 h-4 text-emerald-500" />}
        />
        <KpiCard
          title="Configured Rules"
          value={rules.length}
          comparisonLabel="Active Prometheus rules"
          icon={<Bell className="w-4 h-4 text-primary" />}
        />
      </div>

      {/* Navigation Tabs */}
      <Tabs
        tabs={[
          { id: 'incidents', label: 'Incident Stream', badge: firingCount > 0 ? firingCount : undefined },
          { id: 'rules', label: 'Alert Rules Management', badge: rules.length },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
        variant="boxed"
      />

      {/* Tab 1: Incident Stream */}
      {activeTab === 'incidents' && (
        <div className="space-y-3">
          {incidents.map((inc) => (
            <Card key={inc.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 shrink-0">
                  {inc.severity === 'CRITICAL' ? (
                    <AlertCircle className="w-5 h-5 text-rose-500" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-semibold text-foreground">{inc.title}</h4>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.2 rounded ${
                        inc.severity === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-500'
                          : 'bg-amber-500/20 text-amber-500'
                      }`}
                    >
                      {inc.severity}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.2 rounded font-bold ${
                        inc.status === 'FIRING'
                          ? 'bg-rose-500/10 text-rose-500'
                          : inc.status === 'ACKNOWLEDGED'
                          ? 'bg-amber-500/10 text-amber-500'
                          : 'bg-emerald-500/10 text-emerald-500'
                      }`}
                    >
                      {inc.status}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{inc.description}</p>
                  <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-muted-foreground pt-1">
                    <span>Target: <strong className="text-foreground">{inc.serviceName}</strong></span>
                    <span>Condition: <strong>{inc.condition}</strong></span>
                    <span>Triggered: {inc.triggeredAt}</span>
                    {inc.acknowledgedBy && <span>Ack by: {inc.acknowledgedBy}</span>}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                {inc.status === 'FIRING' && (
                  <Button variant="outline" size="sm" onClick={() => handleAck(inc.id)}>
                    Acknowledge
                  </Button>
                )}
                {inc.status !== 'RESOLVED' && (
                  <Button
                    size="sm"
                    onClick={() => handleResolve(inc.id)}
                    leftIcon={<Check className="w-3.5 h-3.5" />}
                  >
                    Resolve
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Tab 2: Rules Management */}
      {activeTab === 'rules' && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-muted/40 text-muted-foreground border-b border-border uppercase text-[10px]">
              <tr>
                <th className="px-4 py-3 font-sans">Rule Name</th>
                <th className="px-4 py-3">Metric</th>
                <th className="px-4 py-3">Condition</th>
                <th className="px-4 py-3">Evaluation</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Dispatch Channels</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rules.map((rule) => (
                <tr key={rule.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-bold text-foreground font-sans">{rule.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{rule.metric}</td>
                  <td className="px-4 py-3 font-bold text-foreground">
                    {rule.operator === 'GREATER_THAN' ? '>' : '<'} {rule.threshold}{rule.unit}
                  </td>
                  <td className="px-4 py-3">{rule.evaluationPeriod}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        rule.severity === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-500'
                          : 'bg-amber-500/20 text-amber-500'
                      }`}
                    >
                      {rule.severity}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground font-sans">{rule.notificationChannels.join(', ')}</td>
                  <td className="px-4 py-3 text-right">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500">
                      ENABLED
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Alert Modal */}
      <CreateAlertModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={loadData}
      />
    </div>
  )
}
