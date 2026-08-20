import React, { useState, useEffect } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { DataTable, Column } from '../../components/tables/DataTable'
import { FilterBar } from '../../components/tables/FilterBar'
import { Button } from '../../components/ui/Button'
import { Select } from '../../components/ui/Select'
import { CreateConsumerModal } from './CreateConsumerModal'
import { ConsumerDetailsDrawer } from './ConsumerDetailsDrawer'
import { Consumer } from '../../types/consumer.types'
import { consumersApi } from '../../api/consumers.api'
import { formatCompactNumber, formatPercent } from '../../utils/format'
import { Users, Plus, Key, Eye, RefreshCw } from 'lucide-react'

export function ConsumersScreen() {
  const [consumers, setConsumers] = useState<Consumer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [tierFilter, setTierFilter] = useState('ALL')

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [selectedConsumer, setSelectedConsumer] = useState<Consumer | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)

  const loadConsumers = async () => {
    setIsLoading(true)
    try {
      const data = await consumersApi.getConsumers()
      setConsumers(data)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadConsumers()
  }, [])

  const filtered = consumers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesTier = tierFilter === 'ALL' || c.tier === tierFilter
    return matchesSearch && matchesTier
  })

  const columns: Column<Consumer>[] = [
    {
      key: 'name',
      header: 'Consumer Application',
      sortable: true,
      render: (c) => (
        <div>
          <span className="font-semibold text-foreground">{c.name}</span>
          <p className="text-[11px] text-muted-foreground">{c.email}</p>
        </div>
      ),
    },
    {
      key: 'tier',
      header: 'Tier',
      sortable: true,
      render: (c) => (
        <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-muted text-foreground border border-border">
          {c.tier}
        </span>
      ),
    },
    {
      key: 'apiKeys',
      header: 'Active API Key',
      render: (c) => (
        <span className="font-mono text-xs text-muted-foreground bg-muted/30 px-2 py-1 rounded border border-border/60">
          {c.apiKeys[0]?.maskedKey || 'No Key'}
        </span>
      ),
    },
    {
      key: 'rateLimitPolicyName',
      header: 'Assigned Policy',
      render: (c) => <span className="text-xs font-mono text-muted-foreground">{c.rateLimitPolicyName}</span>,
    },
    {
      key: 'requestsCount24h',
      header: 'Requests (24h)',
      sortable: true,
      render: (c) => (
        <span className="font-mono text-xs">{formatCompactNumber(c.requestsCount24h)}</span>
      ),
    },
    {
      key: 'errorRatePercent',
      header: 'Error Rate',
      sortable: true,
      render: (c) => (
        <span className="font-mono text-xs text-emerald-500 font-semibold">
          {formatPercent(c.errorRatePercent)}
        </span>
      ),
    },
    {
      key: 'lastRequestAt',
      header: 'Last Seen',
      render: (c) => <span className="text-xs text-muted-foreground">{c.lastRequestAt}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      width: '70px',
      render: (c) => (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          onClick={() => {
            setSelectedConsumer(c)
            setIsDetailsOpen(true)
          }}
          title="Inspect Consumer"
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
        title="Consumers & API Keys"
        description="Provision and manage registered applications, provisioned API key secrets, and quota assignments."
        badge={
          <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
            {consumers.length} Registered
          </span>
        }
        actions={
          <Button size="sm" onClick={() => setIsCreateOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
            New Consumer
          </Button>
        }
      />

      {/* Filter Bar */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Filter consumers by application or email..."
        onReset={() => {
          setSearchQuery('')
          setTierFilter('ALL')
        }}
        onRefresh={loadConsumers}
        isRefreshing={isLoading}
      >
        <div className="w-36">
          <Select value={tierFilter} onChange={(e) => setTierFilter(e.target.value)}>
            <option value="ALL">All Tiers</option>
            <option value="ENTERPRISE">Enterprise</option>
            <option value="PRO">Pro</option>
            <option value="STARTER">Starter</option>
            <option value="INTERNAL">Internal</option>
          </Select>
        </div>
      </FilterBar>

      {/* Consumers Table */}
      <DataTable
        columns={columns}
        data={filtered}
        isLoading={isLoading}
        emptyMessage="No consumers found matching filters."
        onRowClick={(c) => {
          setSelectedConsumer(c)
          setIsDetailsOpen(true)
        }}
      />

      {/* Create Consumer Modal */}
      <CreateConsumerModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={loadConsumers}
      />

      {/* Consumer Details Drawer */}
      <ConsumerDetailsDrawer
        consumer={selectedConsumer}
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        onRefresh={loadConsumers}
      />
    </div>
  )
}
