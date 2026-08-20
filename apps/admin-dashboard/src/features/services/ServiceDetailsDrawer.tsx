import React, { useState, useEffect } from 'react'
import { Drawer } from '../../components/ui/Drawer'
import { Button } from '../../components/ui/Button'
import { StatusIndicator } from '../../components/common/StatusIndicator'
import { MethodBadge, StatusCodeBadge } from '../../components/ui/Badge'
import { BackendService } from '../../types/service.types'
import { Route } from '../../types/route.types'
import { RequestLog } from '../../types/log.types'
import { servicesApi, ServiceDetailResponse } from '../../api/services.api'
import { formatCompactNumber, formatLatency, formatPercent } from '../../utils/format'
import { Server, Activity, Clock, Cpu, HardDrive, Route as RouteIcon, FileText, CheckCircle2 } from 'lucide-react'

export interface ServiceDetailsDrawerProps {
  serviceId: string | null
  isOpen: boolean
  onClose: () => void
}

export function ServiceDetailsDrawer({ serviceId, isOpen, onClose }: ServiceDetailsDrawerProps) {
  const [data, setData] = useState<ServiceDetailResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (serviceId && isOpen) {
      setIsLoading(true)
      servicesApi.getServiceById(serviceId).then((res) => {
        setData(res || null)
        setIsLoading(false)
      })
    }
  }, [serviceId, isOpen])

  if (!isOpen) return null

  const service = data?.service
  const routes = data?.connectedRoutes || []
  const logs = data?.recentLogs || []

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2.5">
          <Server className="w-5 h-5 text-primary" />
          <span>{service?.name || 'Service Details'}</span>
        </div>
      }
      subtitle={service?.baseUrl}
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <span className="text-xs text-muted-foreground font-mono">Service ID: {service?.id}</span>
          <Button size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      {isLoading || !service ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-24 bg-muted rounded-xl" />
          <div className="h-48 bg-muted rounded-xl" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Status & Quick Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-muted/30 border border-border">
              <span className="text-[10px] uppercase font-mono text-muted-foreground">Health Status</span>
              <div className="mt-1">
                <StatusIndicator status={service.status} size="md" />
              </div>
            </div>
            <div className="p-3 rounded-lg bg-muted/30 border border-border">
              <span className="text-[10px] uppercase font-mono text-muted-foreground">Uptime</span>
              <p className="text-base font-bold font-mono text-foreground mt-0.5">
                {service.uptimePercent}%
              </p>
            </div>
            <div className="p-3 rounded-lg bg-muted/30 border border-border">
              <span className="text-[10px] uppercase font-mono text-muted-foreground">Avg Latency</span>
              <p className="text-base font-bold font-mono text-foreground mt-0.5">
                {formatLatency(service.avgLatencyMs)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-muted/30 border border-border">
              <span className="text-[10px] uppercase font-mono text-muted-foreground">Error Rate</span>
              <p className="text-base font-bold font-mono text-emerald-500 mt-0.5">
                {formatPercent(service.errorRatePercent)}
              </p>
            </div>
          </div>

          {/* Service System Metrics */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-primary" /> Resource Utilization
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
              <div className="space-y-1.5">
                <div className="flex justify-between text-muted-foreground">
                  <span>CPU Utilization</span>
                  <span className="text-foreground font-bold">{service.cpuUsagePercent}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full"
                    style={{ width: `${service.cpuUsagePercent}%` }}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between text-muted-foreground">
                  <span>Memory Usage</span>
                  <span className="text-foreground font-bold">{service.memoryUsageMb} MB / 1024 MB</span>
                </div>
                <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{ width: `${(service.memoryUsageMb / 1024) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Connected Gateway Routes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <RouteIcon className="w-4 h-4 text-primary" /> Connected Ingress Routes ({routes.length})
              </span>
            </div>
            <div className="divide-y divide-border border border-border rounded-lg overflow-hidden bg-card text-xs">
              {routes.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground">No routes mapped to this service.</div>
              ) : (
                routes.map((r) => (
                  <div key={r.id} className="p-3 flex items-center justify-between font-mono">
                    <div className="flex items-center gap-2.5">
                      <MethodBadge method={r.method} />
                      <span className="font-semibold text-foreground">{r.path}</span>
                    </div>
                    <div className="flex items-center gap-4 text-muted-foreground text-[11px]">
                      <span>{formatCompactNumber(r.requestsCount24h)} reqs</span>
                      <span>{formatLatency(r.avgLatencyMs)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Service Logs */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-primary" /> Recent Ingress Requests
            </span>
            <div className="divide-y divide-border border border-border rounded-lg overflow-hidden bg-card text-xs">
              {logs.length === 0 ? (
                <div className="p-4 text-center text-muted-foreground">No recent requests recorded.</div>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="p-3 flex items-center justify-between font-mono">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <StatusCodeBadge code={log.statusCode} />
                      <MethodBadge method={log.method} />
                      <span className="truncate text-foreground">{log.path}</span>
                    </div>
                    <div className="flex items-center gap-3 text-muted-foreground text-[11px] shrink-0">
                      <span>{formatLatency(log.latencyMs)}</span>
                      <span className="text-[10px] text-muted-foreground">{log.timestamp.slice(11, 19)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </Drawer>
  )
}
