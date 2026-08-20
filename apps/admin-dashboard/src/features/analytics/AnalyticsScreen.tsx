import React, { useState, useEffect } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Select } from '../../components/ui/Select'
import { TrafficLineChart } from '../../components/charts/TrafficLineChart'
import { StatusPieChart } from '../../components/charts/StatusPieChart'
import { LatencyAreaChart } from '../../components/charts/LatencyAreaChart'
import { BarChartCard } from '../../components/charts/BarChartCard'
import { analyticsApi } from '../../api/analytics.api'
import { AnalyticsSummary } from '../../types/analytics.types'
import { mockBackendServices } from '../../mocks/services.mock'
import { mockRoutes } from '../../mocks/routes.mock'
import { formatCompactNumber, formatLatency, formatNumber, formatPercent } from '../../utils/format'
import { BarChart3, Activity, Clock, ShieldAlert, Zap, Filter, RefreshCw, Layers } from 'lucide-react'

export function AnalyticsScreen() {
  const [data, setData] = useState<AnalyticsSummary | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('24h')
  const [serviceFilter, setServiceFilter] = useState('ALL')
  const [methodFilter, setMethodFilter] = useState('ALL')

  const loadAnalytics = async () => {
    setIsLoading(true)
    try {
      const res = await analyticsApi.getAnalytics({
        timeRange,
        serviceId: serviceFilter,
        method: methodFilter,
      })
      setData(res)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadAnalytics()
  }, [timeRange, serviceFilter, methodFilter])

  if (isLoading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-muted/60 rounded-md w-1/4" />
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-20 bg-muted/50 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 bg-muted/40 rounded-xl" />
          <div className="h-80 bg-muted/40 rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="API Traffic Analytics"
        description="Deep observability into request volumes, response distributions, latency percentiles, and consumer traffic patterns."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadAnalytics}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Refresh
            </Button>
          </div>
        }
      />

      {/* Global Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
            <Filter className="w-4 h-4 text-primary" />
            <span>Timeframe:</span>
          </div>

          <div className="flex items-center p-1 rounded-lg bg-muted/60 border border-border">
            {(['5m', '15m', '1h', '6h', '24h', '7d', '30d'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer ${
                  timeRange === r
                    ? 'bg-card text-foreground font-semibold shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {r}
              </button>
            ))}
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
            <Select value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)}>
              <option value="ALL">All Methods</option>
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
            </Select>
          </div>
        </div>

        <span className="text-xs font-mono text-muted-foreground">
          Auto-refreshing every 10s
        </span>
      </div>

      {/* 7 Summary Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 font-mono">
        <Card className="p-3">
          <span className="text-[10px] uppercase text-muted-foreground">Total Ingress</span>
          <p className="text-lg font-bold text-foreground mt-0.5">{formatCompactNumber(data.totalRequests)}</p>
          <span className="text-[10px] text-muted-foreground">{formatNumber(data.totalRequests)} reqs</span>
        </Card>
        <Card className="p-3">
          <span className="text-[10px] uppercase text-muted-foreground">Throughput</span>
          <p className="text-lg font-bold text-cyan-400 mt-0.5">{formatCompactNumber(data.requestsPerSecond)}</p>
          <span className="text-[10px] text-muted-foreground">reqs / sec</span>
        </Card>
        <Card className="p-3">
          <span className="text-[10px] uppercase text-muted-foreground">Success Rate</span>
          <p className="text-lg font-bold text-emerald-500 mt-0.5">{data.successRatePercent}%</p>
          <span className="text-[10px] text-muted-foreground">2xx / 3xx</span>
        </Card>
        <Card className="p-3">
          <span className="text-[10px] uppercase text-muted-foreground">Error Rate</span>
          <p className="text-lg font-bold text-rose-500 mt-0.5">{data.errorRatePercent}%</p>
          <span className="text-[10px] text-muted-foreground">4xx / 5xx</span>
        </Card>
        <Card className="p-3">
          <span className="text-[10px] uppercase text-muted-foreground">Avg Latency</span>
          <p className="text-lg font-bold text-foreground mt-0.5">{formatLatency(data.avgLatencyMs)}</p>
          <span className="text-[10px] text-muted-foreground">Gateway round-trip</span>
        </Card>
        <Card className="p-3">
          <span className="text-[10px] uppercase text-muted-foreground">P95 Latency</span>
          <p className="text-lg font-bold text-amber-400 mt-0.5">{formatLatency(data.p95LatencyMs)}</p>
          <span className="text-[10px] text-muted-foreground">95th Percentile</span>
        </Card>
        <Card className="p-3">
          <span className="text-[10px] uppercase text-muted-foreground">Rate Blocked</span>
          <p className="text-lg font-bold text-rose-400 mt-0.5">{formatCompactNumber(data.rateLimitedCount)}</p>
          <span className="text-[10px] text-muted-foreground">429 Throttled</span>
        </Card>
      </div>

      {/* Row 1 Charts: Ingress Traffic Over Time + Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle>Ingress Traffic Over Time</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Total request volume segregated by response status code family</p>
          </CardHeader>
          <CardContent className="pt-2">
            <TrafficLineChart data={data.timeSeries} height={280} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>HTTP Status Codes</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Distribution breakdown of ingress requests</p>
          </CardHeader>
          <CardContent className="pt-2">
            <StatusPieChart data={data.statusDistribution} height={260} />
          </CardContent>
        </Card>
      </div>

      {/* Row 2 Charts: Latency Percentiles (P50, P90, P95, P99) + Volume by Service */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Latency Percentiles Trend (P50, P90, P95, P99)</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Tracking tail latency outliers and SLA compliance</p>
          </CardHeader>
          <CardContent className="pt-2">
            <LatencyAreaChart data={data.latencyPercentiles} height={260} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Traffic Volume by Backend Service</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Relative load distributed to upstream microservice clusters</p>
          </CardHeader>
          <CardContent className="pt-2">
            <BarChartCard
              horizontal
              data={data.serviceVolumes.map((s) => ({
                name: s.serviceName,
                value: s.requestsCount,
                color: '#3b82f6',
              }))}
              height={260}
            />
          </CardContent>
        </Card>
      </div>

      {/* Row 3 Charts: Traffic by Endpoint + Top Consumers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Top API Endpoints by Traffic Volume</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Most active ingress routes</p>
          </CardHeader>
          <CardContent className="pt-2">
            <BarChartCard
              horizontal
              data={data.endpointVolumes.map((ep) => ({
                name: ep.routePath,
                value: ep.requestsCount,
                color: '#10b981',
              }))}
              height={260}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Top API Consumers by Request Volume</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Applications generating the most traffic on APIGuard</p>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="divide-y divide-border font-mono text-xs">
              {data.topConsumers.map((c) => (
                <div key={c.consumerId} className="py-3 flex items-center justify-between">
                  <div>
                    <span className="font-sans font-semibold text-foreground">{c.consumerName}</span>
                    <p className="text-[11px] text-muted-foreground">{c.blockedCount} throttled attempts</p>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-foreground">{formatNumber(c.requestsCount)}</span>
                    <span className="text-[11px] text-muted-foreground block">({c.percentage}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
