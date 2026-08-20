import React, { useState, useEffect } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { StatusIndicator } from '../../components/common/StatusIndicator'
import { ObservabilityTelemetry } from '../../types/observability.types'
import { observabilityApi } from '../../api/observability.api'
import { mockBackendServices } from '../../mocks/services.mock'
import { formatCompactNumber, formatLatency, formatPercent } from '../../utils/format'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts'
import { Activity, Server, Database, Layers, Radio, Cpu, HardDrive, RefreshCw, CheckCircle2 } from 'lucide-react'

export function ObservabilityScreen() {
  const [telemetry, setTelemetry] = useState<ObservabilityTelemetry | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const loadTelemetry = async () => {
    setIsLoading(true)
    try {
      const data = await observabilityApi.getTelemetry()
      setTelemetry(data)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadTelemetry()
  }, [])

  if (isLoading || !telemetry) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-muted/60 rounded-md w-1/4" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-36 bg-muted/50 rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  const { gatewayNodes, redisCluster, database, messageQueue, prometheusTargets, systemCpuTimeSeries, systemMemoryTimeSeries, activeConnectionsTimeSeries } = telemetry

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Observability & System Health"
        description="Cluster infrastructure telemetry, Prometheus scraping targets, distributed database nodes, and system gauges."
        badge={
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-mono font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> All Systems Nominal
          </div>
        }
        actions={
          <Button variant="outline" size="sm" onClick={loadTelemetry} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
            Scrape Telemetry
          </Button>
        }
      />

      {/* Infrastructure Core 4 Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Gateway Cluster */}
        <Card className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <span className="font-bold text-sm text-foreground flex items-center gap-1.5">
                <Server className="w-4 h-4 text-primary" /> {gatewayNodes.name}
              </span>
              <StatusIndicator status={gatewayNodes.status} size="sm" showText={false} />
            </div>
            <p className="text-xs text-muted-foreground mt-1.5 font-mono">{gatewayNodes.primaryHost}</p>
            <div className="grid grid-cols-2 gap-2 mt-3 text-xs font-mono">
              <div className="p-2 rounded bg-muted/40">
                <span className="text-[10px] text-muted-foreground block">CPU Usage</span>
                <span className="font-bold text-foreground">{gatewayNodes.cpuUsagePercent}%</span>
              </div>
              <div className="p-2 rounded bg-muted/40">
                <span className="text-[10px] text-muted-foreground block">Memory</span>
                <span className="font-bold text-foreground">{gatewayNodes.memoryUsageMb} MB</span>
              </div>
            </div>
          </div>
          <div className="text-[11px] font-mono text-muted-foreground pt-3 mt-2 border-t border-border/60">
            {gatewayNodes.nodesCount} active nodes • {gatewayNodes.uptimePercent}% uptime
          </div>
        </Card>

        {/* Redis Cluster */}
        <Card className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <span className="font-bold text-sm text-foreground flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-amber-500" /> Redis Rate Limiter
              </span>
              <StatusIndicator status={redisCluster.status} size="sm" showText={false} />
            </div>
            <p className="text-xs text-muted-foreground mt-1.5 font-mono">{redisCluster.primaryHost}</p>
            <div className="grid grid-cols-2 gap-2 mt-3 text-xs font-mono">
              <div className="p-2 rounded bg-muted/40">
                <span className="text-[10px] text-muted-foreground block">Hit Rate</span>
                <span className="font-bold text-emerald-500">94.8%</span>
              </div>
              <div className="p-2 rounded bg-muted/40">
                <span className="text-[10px] text-muted-foreground block">Memory</span>
                <span className="font-bold text-foreground">{redisCluster.memoryUsageMb} MB</span>
              </div>
            </div>
          </div>
          <div className="text-[11px] font-mono text-muted-foreground pt-3 mt-2 border-t border-border/60">
            3-node Redis cluster • 28.4K ops/sec
          </div>
        </Card>

        {/* PostgreSQL Database */}
        <Card className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <span className="font-bold text-sm text-foreground flex items-center gap-1.5">
                <Database className="w-4 h-4 text-cyan-500" /> PostgreSQL Primary
              </span>
              <StatusIndicator status={database.status} size="sm" showText={false} />
            </div>
            <p className="text-xs text-muted-foreground mt-1.5 font-mono truncate">{database.primaryHost}</p>
            <div className="grid grid-cols-2 gap-2 mt-3 text-xs font-mono">
              <div className="p-2 rounded bg-muted/40">
                <span className="text-[10px] text-muted-foreground block">Pool</span>
                <span className="font-bold text-foreground">32 / 100</span>
              </div>
              <div className="p-2 rounded bg-muted/40">
                <span className="text-[10px] text-muted-foreground block">Replica Lag</span>
                <span className="font-bold text-foreground">0.2ms</span>
              </div>
            </div>
          </div>
          <div className="text-[11px] font-mono text-muted-foreground pt-3 mt-2 border-t border-border/60">
            v16.2 • Primary + 1 Replica
          </div>
        </Card>

        {/* Kafka / Message Broker */}
        <Card className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <span className="font-bold text-sm text-foreground flex items-center gap-1.5">
                <Radio className="w-4 h-4 text-purple-500" /> Event Stream (Kafka)
              </span>
              <StatusIndicator status={messageQueue.status} size="sm" showText={false} />
            </div>
            <p className="text-xs text-muted-foreground mt-1.5 font-mono">{messageQueue.primaryHost}</p>
            <div className="grid grid-cols-2 gap-2 mt-3 text-xs font-mono">
              <div className="p-2 rounded bg-muted/40">
                <span className="text-[10px] text-muted-foreground block">Ingestion</span>
                <span className="font-bold text-foreground">14.2K msg/s</span>
              </div>
              <div className="p-2 rounded bg-muted/40">
                <span className="text-[10px] text-muted-foreground block">Lag</span>
                <span className="font-bold text-emerald-500">12 msgs</span>
              </div>
            </div>
          </div>
          <div className="text-[11px] font-mono text-muted-foreground pt-3 mt-2 border-t border-border/60">
            3 Brokers • 14 Partitioned Topics
          </div>
        </Card>
      </div>

      {/* Charts: System CPU & Memory Over Time */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>System CPU Utilization (%)</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">CPU consumption across gateway, Redis, and database nodes</p>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={systemCpuTimeSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} opacity={0.6} />
                  <XAxis dataKey="timestamp" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '8px',
                      color: 'hsl(var(--card-foreground))',
                      fontSize: '12px',
                    }}
                  />
                  <Legend verticalAlign="top" align="right" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px', paddingBottom: '10px' }} />
                  <Line type="monotone" dataKey="gatewayCpu" name="Gateway Cluster" stroke="#3b82f6" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="redisCpu" name="Redis Cache" stroke="#f59e0b" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="dbCpu" name="PostgreSQL" stroke="#10b981" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Active TCP Connections & Event Loop Lag</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Concurrent client sockets and Node.js event loop scheduling latency</p>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={activeConnectionsTimeSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} opacity={0.6} />
                  <XAxis dataKey="timestamp" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '8px',
                      color: 'hsl(var(--card-foreground))',
                      fontSize: '12px',
                    }}
                  />
                  <Legend verticalAlign="top" align="right" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px', paddingBottom: '10px' }} />
                  <Line type="monotone" dataKey="connections" name="Active Connections" stroke="#0ea5e9" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="eventLoopLagMs" name="Loop Lag (ms)" stroke="#8b5cf6" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Prometheus Scrape Targets Table (Reflecting prometheus.yml) */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Prometheus Metrics Scrape Targets</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Configured via <code>infrastructure/prometheus/prometheus.yml</code>
              </p>
            </div>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground">
              Interval: 5s
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="rounded-b-xl border-t border-border overflow-hidden">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-muted/40 text-muted-foreground border-b border-border uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-3">Job Name</th>
                  <th className="px-4 py-3">Endpoint Target</th>
                  <th className="px-4 py-3">Scrape State</th>
                  <th className="px-4 py-3">Interval</th>
                  <th className="px-4 py-3">Last Scrape</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3 text-right">Samples Scraped</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {prometheusTargets.map((target, idx) => (
                  <tr key={idx} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-bold text-foreground font-sans">{target.jobName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{target.endpoint}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                        <CheckCircle2 className="w-3 h-3" /> UP
                      </span>
                    </td>
                    <td className="px-4 py-3">{target.scrapeInterval}</td>
                    <td className="px-4 py-3 text-muted-foreground">{target.lastScrapeTime}</td>
                    <td className="px-4 py-3">{target.lastScrapeDurationMs}ms</td>
                    <td className="px-4 py-3 text-right font-bold text-foreground">{target.samplesScraped} metrics</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
