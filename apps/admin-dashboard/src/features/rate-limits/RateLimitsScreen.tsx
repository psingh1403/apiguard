import React, { useState, useEffect } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardContent, KpiCard } from '../../components/ui/Card'
import { DataTable, Column } from '../../components/tables/DataTable'
import { FilterBar } from '../../components/tables/FilterBar'
import { Button } from '../../components/ui/Button'
import { StatusIndicator } from '../../components/common/StatusIndicator'
import { CreatePolicyModal } from './CreatePolicyModal'
import { RateLimitPolicy, RateLimitViolation } from '../../types/rateLimit.types'
import { rateLimitsApi } from '../../api/rateLimits.api'
import { formatCompactNumber, formatNumber } from '../../utils/format'
import { ShieldAlert, Plus, Zap, AlertTriangle, Power, Trash2, Layers, CheckCircle2 } from 'lucide-react'
import { useToast } from '../../hooks/useToast'

export function RateLimitsScreen() {
  const { showToast } = useToast()
  const [policies, setPolicies] = useState<RateLimitPolicy[]>([])
  const [violations, setViolations] = useState<RateLimitViolation[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [pData, vData] = await Promise.all([
        rateLimitsApi.getPolicies(),
        rateLimitsApi.getViolations(),
      ])
      setPolicies(pData)
      setViolations(vData)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleToggle = async (id: string, enabled: boolean) => {
    await rateLimitsApi.togglePolicy(id, enabled)
    showToast('info', 'Policy Updated', `Policy status toggled to ${enabled ? 'Active' : 'Disabled'}.`)
    loadData()
  }

  const handleDelete = async (id: string) => {
    await rateLimitsApi.deletePolicy(id)
    showToast('warning', 'Policy Removed', 'Rate limit policy deleted from Redis.')
    loadData()
  }

  const totalEvaluated = policies.reduce((acc, p) => acc + p.evaluatedRequests24h, 0)
  const totalBlocked = policies.reduce((acc, p) => acc + p.blockedRequests24h, 0)
  const activeCount = policies.filter((p) => p.enabled).length

  const filteredPolicies = policies.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.scope.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const columns: Column<RateLimitPolicy>[] = [
    {
      key: 'name',
      header: 'Policy Name',
      sortable: true,
      render: (p) => (
        <div>
          <span className="font-semibold text-foreground">{p.name}</span>
          <p className="text-[11px] text-muted-foreground line-clamp-1">{p.description}</p>
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Scope',
      sortable: true,
      render: (p) => (
        <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-muted text-foreground border border-border">
          {p.scope}
        </span>
      ),
    },
    {
      key: 'limit',
      header: 'Limit & Window',
      render: (p) => (
        <div className="font-mono text-xs">
          <span className="font-bold text-foreground">{p.limit} reqs</span>
          <span className="text-muted-foreground"> / {p.window.toLowerCase()}</span>
          {p.burstLimit > p.limit && (
            <p className="text-[10px] text-muted-foreground">Burst: {p.burstLimit}</p>
          )}
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (p) => (
        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20 font-semibold">
          {p.action} ({p.statusCode})
        </span>
      ),
    },
    {
      key: 'evaluatedRequests24h',
      header: 'Evaluated (24h)',
      sortable: true,
      render: (p) => (
        <span className="font-mono text-xs">{formatCompactNumber(p.evaluatedRequests24h)}</span>
      ),
    },
    {
      key: 'blockedRequests24h',
      header: 'Blocked (429)',
      sortable: true,
      render: (p) => (
        <span className="font-mono text-xs text-rose-500 font-semibold">
          {formatCompactNumber(p.blockedRequests24h)}
        </span>
      ),
    },
    {
      key: 'enabled',
      header: 'Status',
      sortable: true,
      render: (p) => (
        <StatusIndicator
          status={p.enabled ? 'active' : 'inactive'}
          label={p.enabled ? 'Active' : 'Disabled'}
          size="sm"
        />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            onClick={() => handleToggle(p.id, !p.enabled)}
            title={p.enabled ? 'Disable' : 'Enable'}
          >
            <Power className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-rose-500"
            onClick={() => handleDelete(p.id)}
            title="Delete"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Distributed Rate Limiting"
        description="Configure sliding-window token bucket throttles across Client IP, User ID, API Key, and Global scopes."
        actions={
          <Button size="sm" onClick={() => setIsCreateOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
            Create Policy
          </Button>
        }
      />

      {/* Top 4 Rate Limiting KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Evaluated"
          value={formatCompactNumber(totalEvaluated)}
          comparisonLabel="Evaluated by Redis cluster"
          icon={<Zap className="w-4 h-4 text-cyan-400" />}
        />
        <KpiCard
          title="Throttled Requests (429)"
          value={formatCompactNumber(totalBlocked)}
          comparisonLabel="Excessive rate drops"
          icon={<ShieldAlert className="w-4 h-4 text-rose-400" />}
        />
        <KpiCard
          title="Active Policies"
          value={`${activeCount} / ${policies.length}`}
          comparisonLabel="Redis sliding window rules"
          icon={<Layers className="w-4 h-4 text-primary" />}
        />
        <KpiCard
          title="Cluster State"
          value="Healthy"
          comparisonLabel="Redis 3-node shard cluster"
          icon={<CheckCircle2 className="w-4 h-4 text-emerald-500" />}
        />
      </div>

      {/* Filter Bar */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Filter policies by name or scope..."
        onReset={() => setSearchQuery('')}
        onRefresh={loadData}
        isRefreshing={isLoading}
      />

      {/* Policy DataTable */}
      <DataTable
        columns={columns}
        data={filteredPolicies}
        isLoading={isLoading}
        emptyMessage="No rate limit policies found."
      />

      {/* Recent Rate Limit Violations Stream */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Recent Rate Limit Violations</CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">Real-time stream of 429 Too Many Requests responses returned by gateway</p>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border border-t border-border">
            {violations.map((v) => (
              <div key={v.id} className="p-3.5 px-5 flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-3">
                  <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-500 font-bold text-[10px]">
                    429 BLOCKED
                  </span>
                  <div>
                    <span className="font-semibold text-foreground">{v.identifier}</span>
                    <span className="text-muted-foreground ml-2">({v.scope})</span>
                    <p className="text-[11px] text-muted-foreground font-sans mt-0.5">
                      Target route: <code>{v.routePath}</code>
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-amber-500 font-semibold">{v.attemptedRate}</span>
                  <span className="text-[10px] text-muted-foreground block">{v.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Create Policy Modal */}
      <CreatePolicyModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={loadData}
      />
    </div>
  )
}
