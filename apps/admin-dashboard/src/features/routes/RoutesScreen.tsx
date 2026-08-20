import React, { useState, useEffect } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { DataTable, Column } from '../../components/tables/DataTable'
import { FilterBar } from '../../components/tables/FilterBar'
import { Button } from '../../components/ui/Button'
import { Select } from '../../components/ui/Select'
import { MethodBadge } from '../../components/ui/Badge'
import { StatusIndicator } from '../../components/common/StatusIndicator'
import { CreateRouteDrawer } from './CreateRouteDrawer'
import { RouteDetailsDrawer } from './RouteDetailsDrawer'
import { Route } from '../../types/route.types'
import { routesApi } from '../../api/routes.api'
import { mockBackendServices } from '../../mocks/services.mock'
import { formatCompactNumber, formatLatency } from '../../utils/format'
import { Plus, Route as RouteIcon, Eye, Trash2, Power } from 'lucide-react'
import { useToast } from '../../hooks/useToast'

export function RoutesScreen() {
  const { showToast } = useToast()
  const [routes, setRoutes] = useState<Route[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [methodFilter, setMethodFilter] = useState('ALL')
  const [serviceFilter, setServiceFilter] = useState('ALL')
  const [authFilter, setAuthFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)

  const loadRoutes = async () => {
    setIsLoading(true)
    try {
      const data = await routesApi.getRoutes({
        search: searchQuery,
        method: methodFilter,
        serviceId: serviceFilter,
        authType: authFilter,
        enabled: statusFilter === 'ALL' ? undefined : statusFilter === 'ACTIVE',
      })
      setRoutes(data)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadRoutes()
  }, [searchQuery, methodFilter, serviceFilter, authFilter, statusFilter])

  const handleToggle = async (id: string, enabled: boolean) => {
    await routesApi.toggleRoute(id, enabled)
    showToast('info', 'Route Updated', `Route status toggled to ${enabled ? 'Active' : 'Disabled'}.`)
    loadRoutes()
    if (selectedRoute?.id === id) {
      setSelectedRoute((prev) => (prev ? { ...prev, enabled } : null))
    }
  }

  const handleDelete = async (id: string) => {
    await routesApi.deleteRoute(id)
    showToast('warning', 'Route Removed', 'Route configuration has been deleted.')
    loadRoutes()
  }

  const columns: Column<Route>[] = [
    {
      key: 'method',
      header: 'Method',
      width: '90px',
      sortable: true,
      render: (r) => <MethodBadge method={r.method} />,
    },
    {
      key: 'path',
      header: 'Route Path',
      sortable: true,
      render: (r) => (
        <div className="space-y-0.5">
          <span className="font-mono font-semibold text-foreground">{r.path}</span>
          <p className="text-[11px] text-muted-foreground line-clamp-1">{r.name}</p>
        </div>
      ),
    },
    {
      key: 'serviceName',
      header: 'Backend Service',
      sortable: true,
      render: (r) => (
        <div>
          <span className="font-medium text-foreground">{r.serviceName}</span>
          <p className="text-[11px] font-mono text-muted-foreground">{r.targetUrl}</p>
        </div>
      ),
    },
    {
      key: 'authType',
      header: 'Auth Policy',
      sortable: true,
      render: (r) => (
        <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-muted text-foreground border border-border">
          {r.authType}
        </span>
      ),
    },
    {
      key: 'rateLimitFormatted',
      header: 'Rate Limit',
      render: (r) => (
        <span className="text-xs font-mono text-muted-foreground">
          {r.rateLimitFormatted || 'Global'}
        </span>
      ),
    },
    {
      key: 'requestsCount24h',
      header: 'Requests (24h)',
      sortable: true,
      render: (r) => (
        <span className="font-mono font-medium">{formatCompactNumber(r.requestsCount24h)}</span>
      ),
    },
    {
      key: 'avgLatencyMs',
      header: 'Avg Latency',
      sortable: true,
      render: (r) => (
        <span className="font-mono text-xs text-muted-foreground">{formatLatency(r.avgLatencyMs)}</span>
      ),
    },
    {
      key: 'enabled',
      header: 'Status',
      sortable: true,
      render: (r) => (
        <StatusIndicator
          status={r.enabled ? 'active' : 'inactive'}
          label={r.enabled ? 'Active' : 'Disabled'}
          size="sm"
        />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            onClick={() => {
              setSelectedRoute(r)
              setIsDetailsOpen(true)
            }}
            title="Inspect Route"
          >
            <Eye className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            onClick={() => handleToggle(r.id, !r.enabled)}
            title={r.enabled ? 'Disable' : 'Enable'}
          >
            <Power className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-rose-500"
            onClick={() => handleDelete(r.id)}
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
        title="API Gateway Routes"
        description="Configure ingress endpoints, authentication scopes, rate-limiting policies, and upstream service proxies."
        badge={
          <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
            {routes.length} Registered
          </span>
        }
        actions={
          <Button size="sm" onClick={() => setIsCreateOpen(true)} leftIcon={<Plus className="w-4 h-4" />}>
            Create Route
          </Button>
        }
      />

      {/* Filter Controls */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Filter routes by path, name, or service..."
        onReset={() => {
          setSearchQuery('')
          setMethodFilter('ALL')
          setServiceFilter('ALL')
          setAuthFilter('ALL')
          setStatusFilter('ALL')
        }}
        onRefresh={loadRoutes}
        isRefreshing={isLoading}
      >
        <div className="w-28">
          <Select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)}>
            <option value="ALL">All Methods</option>
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="PATCH">PATCH</option>
            <option value="DELETE">DELETE</option>
          </Select>
        </div>

        <div className="w-40">
          <Select value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)}>
            <option value="ALL">All Services</option>
            {mockBackendServices.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="w-32">
          <Select value={authFilter} onChange={(e) => setAuthFilter(e.target.value)}>
            <option value="ALL">All Auth</option>
            <option value="JWT">JWT</option>
            <option value="API_KEY">API Key</option>
            <option value="NONE">None (Public)</option>
          </Select>
        </div>

        <div className="w-28">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="DISABLED">Disabled</option>
          </Select>
        </div>
      </FilterBar>

      {/* Routes Table */}
      <DataTable
        columns={columns}
        data={routes}
        isLoading={isLoading}
        emptyMessage="No routes match your active filters."
        onRowClick={(r) => {
          setSelectedRoute(r)
          setIsDetailsOpen(true)
        }}
        pageSize={10}
      />

      {/* Create Route Drawer */}
      <CreateRouteDrawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={loadRoutes}
      />

      {/* Route Inspection Drawer */}
      <RouteDetailsDrawer
        route={selectedRoute}
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        onToggle={handleToggle}
        onDelete={handleDelete}
      />
    </div>
  )
}
