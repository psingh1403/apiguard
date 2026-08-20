import React, { useState, useEffect } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardContent, KpiCard } from '../../components/ui/Card'
import { DataTable, Column } from '../../components/tables/DataTable'
import { FilterBar } from '../../components/tables/FilterBar'
import { Button } from '../../components/ui/Button'
import { Select } from '../../components/ui/Select'
import { SecurityEventDrawer } from './SecurityEventDrawer'
import { SecurityEvent, SecurityKPIs } from '../../types/security.types'
import { securityApi } from '../../api/security.api'
import { formatCompactNumber, formatPercent } from '../../utils/format'
import { ShieldCheck, ShieldAlert, Key, Lock, Eye, AlertOctagon, RefreshCw } from 'lucide-react'

export function SecurityScreen() {
  const [kpis, setKpis] = useState<SecurityKPIs | null>(null)
  const [events, setEvents] = useState<SecurityEvent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [severityFilter, setSeverityFilter] = useState('ALL')

  const [selectedEvent, setSelectedEvent] = useState<SecurityEvent | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)

  const loadData = async () => {
    setIsLoading(true)
    try {
      const res = await securityApi.getSecurityData()
      setKpis(res.kpis)
      setEvents(res.events)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredEvents = events.filter((e) => {
    const matchesSearch =
      e.eventName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.sourceIp.includes(searchQuery) ||
      e.targetRoute.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesSeverity = severityFilter === 'ALL' || e.severity === severityFilter
    return matchesSearch && matchesSeverity
  })

  const columns: Column<SecurityEvent>[] = [
    {
      key: 'eventName',
      header: 'Security Incident',
      sortable: true,
      render: (e) => (
        <div>
          <span className="font-semibold text-foreground">{e.eventName}</span>
          <p className="text-[11px] font-mono text-muted-foreground">{e.method} {e.targetRoute}</p>
        </div>
      ),
    },
    {
      key: 'severity',
      header: 'Severity',
      sortable: true,
      render: (e) => {
        const colors = {
          CRITICAL: 'bg-rose-500/20 text-rose-500 border-rose-500/30',
          HIGH: 'bg-amber-500/20 text-amber-500 border-amber-500/30',
          MEDIUM: 'bg-blue-500/20 text-blue-500 border-blue-500/30',
          LOW: 'bg-muted text-muted-foreground border-border',
        }
        return (
          <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${colors[e.severity]}`}>
            {e.severity}
          </span>
        )
      },
    },
    {
      key: 'sourceIp',
      header: 'Source IP',
      sortable: true,
      render: (e) => (
        <div className="font-mono text-xs">
          <span className="font-semibold text-foreground">{e.sourceIp}</span>
          <span className="text-[10px] text-muted-foreground block">{e.geoCountry || 'Unknown'}</span>
        </div>
      ),
    },
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (e) => <span className="text-xs text-muted-foreground font-mono">{e.timestamp}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (e) => (
        <span
          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
            e.status === 'BLOCKED'
              ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
              : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
          }`}
        >
          {e.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Inspect',
      width: '70px',
      render: (e) => (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          onClick={() => {
            setSelectedEvent(e)
            setIsDetailsOpen(true)
          }}
        >
          <Eye className="w-4 h-4" />
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Security & Threat Center"
        description="Monitor authentication failures, invalid token signatures, brute-force anomalies, and WAF inspection drops."
        badge={
          <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            WAF & Token Guard Active
          </span>
        }
        actions={
          <Button variant="outline" size="sm" onClick={loadData} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh Threats
          </Button>
        }
      />

      {/* Security 6 KPIs */}
      {kpis && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono">
          <KpiCard
            title="Total Auth Reqs"
            value={formatCompactNumber(kpis.totalAuthRequests24h)}
            comparisonLabel="JWT & API Key tokens"
            icon={<Lock className="w-4 h-4 text-primary" />}
          />
          <KpiCard
            title="Failed Auth"
            value={formatPercent(kpis.failedAuthPercent)}
            comparisonLabel={`${kpis.failedAuthRequests24h} failures`}
            icon={<AlertOctagon className="w-4 h-4 text-rose-400" />}
          />
          <KpiCard
            title="Invalid JWTs"
            value={kpis.invalidJwtCount}
            comparisonLabel="Signature mismatches"
            icon={<ShieldAlert className="w-4 h-4 text-amber-400" />}
          />
          <KpiCard
            title="Expired Tokens"
            value={kpis.expiredTokenCount}
            comparisonLabel="Clock expiration drops"
            icon={<Key className="w-4 h-4 text-cyan-400" />}
          />
          <KpiCard
            title="Invalid Keys"
            value={kpis.invalidApiKeyCount}
            comparisonLabel="Unknown or revoked"
            icon={<ShieldAlert className="w-4 h-4 text-purple-400" />}
          />
          <KpiCard
            title="Blocked Threats"
            value={kpis.blockedThreatsCount}
            comparisonLabel="WAF & Brute Force"
            icon={<ShieldCheck className="w-4 h-4 text-emerald-500" />}
          />
        </div>
      )}

      {/* Filter Bar */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search event, source IP, or route..."
        onReset={() => {
          setSearchQuery('')
          setSeverityFilter('ALL')
        }}
        onRefresh={loadData}
        isRefreshing={isLoading}
      >
        <div className="w-36">
          <Select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </Select>
        </div>
      </FilterBar>

      {/* Security Events Table */}
      <DataTable
        columns={columns}
        data={filteredEvents}
        isLoading={isLoading}
        emptyMessage="No security events detected."
        onRowClick={(e) => {
          setSelectedEvent(e)
          setIsDetailsOpen(true)
        }}
      />

      {/* Security Event Drawer */}
      <SecurityEventDrawer
        event={selectedEvent}
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
      />
    </div>
  )
}
