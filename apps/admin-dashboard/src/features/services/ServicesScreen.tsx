import React, { useState, useEffect } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { FilterBar } from '../../components/tables/FilterBar'
import { StatusIndicator } from '../../components/common/StatusIndicator'
import { ServiceDetailsDrawer } from './ServiceDetailsDrawer'
import { BackendService } from '../../types/service.types'
import { servicesApi } from '../../api/services.api'
import { formatCompactNumber, formatLatency, formatPercent, formatRelativeTime } from '../../utils/format'
import { Server, Activity, Route as RouteIcon, Cpu, RefreshCw, LayoutGrid, List, ArrowRight } from 'lucide-react'

export function ServicesScreen() {
  const [services, setServices] = useState<BackendService[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')

  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)

  const loadServices = async () => {
    setIsLoading(true)
    try {
      const data = await servicesApi.getServices()
      setServices(data)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadServices()
  }, [])

  const filteredServices = services.filter((s) => {
    const matchesQuery =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.baseUrl.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter.toLowerCase()
    return matchesQuery && matchesStatus
  })

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Backend Microservices"
        description="Monitor upstream cluster nodes, health check intervals, uptime percentiles, and resource utilization."
        badge={
          <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            {services.length} Healthy Nodes
          </span>
        }
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center p-1 rounded-lg bg-muted/60 border border-border">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded cursor-pointer ${
                  viewMode === 'grid' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                }`}
                title="Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded cursor-pointer ${
                  viewMode === 'table' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        }
      />

      {/* Filter Bar */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Filter services by name, port, or URL..."
        onReset={() => {
          setSearchQuery('')
          setStatusFilter('ALL')
        }}
        onRefresh={loadServices}
        isRefreshing={isLoading}
      />

      {/* Grid View */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((service) => (
            <Card
              key={service.id}
              hoverEffect
              onClick={() => {
                setSelectedServiceId(service.id)
                setIsDetailsOpen(true)
              }}
              className="cursor-pointer flex flex-col justify-between"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-primary/10 text-primary border border-primary/20">
                      <Server className="w-4 h-4" />
                    </div>
                    <div>
                      <CardTitle className="text-sm">{service.name}</CardTitle>
                      <span className="text-[11px] font-mono text-muted-foreground">{service.baseUrl}</span>
                    </div>
                  </div>
                  <StatusIndicator status={service.status} size="sm" />
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-2">{service.description}</p>
              </CardHeader>

              <CardContent className="pt-0 space-y-4">
                {/* Metric Strip */}
                <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-muted/40 text-xs font-mono">
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Latency</span>
                    <span className="font-semibold text-foreground">{formatLatency(service.avgLatencyMs)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block">24h Volume</span>
                    <span className="font-semibold text-foreground">{formatCompactNumber(service.requestsCount24h)}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Error Rate</span>
                    <span className="font-semibold text-emerald-500">{formatPercent(service.errorRatePercent)}</span>
                  </div>
                </div>

                {/* Resource Gauges */}
                <div className="space-y-2 text-xs font-mono">
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-muted-foreground">
                      <span>CPU ({service.cpuUsagePercent}%)</span>
                      <span>Memory ({service.memoryUsageMb} MB)</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-primary" style={{ width: `${service.cpuUsagePercent}%` }} />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-border/60">
                  <span className="flex items-center gap-1">
                    <RouteIcon className="w-3 h-3" /> {service.activeRoutesCount} Active Routes
                  </span>
                  <span>Checked {formatRelativeTime(service.lastHealthCheck)}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        /* Table View */
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/40 text-xs font-semibold text-muted-foreground uppercase font-mono border-b border-border">
              <tr>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Base URL</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Uptime</th>
                <th className="px-4 py-3">Avg Latency</th>
                <th className="px-4 py-3">24h Requests</th>
                <th className="px-4 py-3">Routes</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono text-xs">
              {filteredServices.map((service) => (
                <tr
                  key={service.id}
                  onClick={() => {
                    setSelectedServiceId(service.id)
                    setIsDetailsOpen(true)
                  }}
                  className="hover:bg-muted/30 transition-colors cursor-pointer"
                >
                  <td className="px-4 py-3.5 font-bold text-foreground font-sans">{service.name}</td>
                  <td className="px-4 py-3.5 text-muted-foreground">{service.baseUrl}</td>
                  <td className="px-4 py-3.5">
                    <StatusIndicator status={service.status} size="sm" />
                  </td>
                  <td className="px-4 py-3.5">{service.uptimePercent}%</td>
                  <td className="px-4 py-3.5">{formatLatency(service.avgLatencyMs)}</td>
                  <td className="px-4 py-3.5">{formatCompactNumber(service.requestsCount24h)}</td>
                  <td className="px-4 py-3.5">{service.activeRoutesCount}</td>
                  <td className="px-4 py-3.5 text-right">
                    <Button variant="ghost" size="sm" className="h-7 text-xs text-primary" rightIcon={<ArrowRight className="w-3 h-3" />}>
                      Details
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Service Details Drawer */}
      <ServiceDetailsDrawer
        serviceId={selectedServiceId}
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
      />
    </div>
  )
}
