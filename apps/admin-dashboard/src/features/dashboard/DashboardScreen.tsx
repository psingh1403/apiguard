import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  Zap,
  AlertOctagon,
  Clock,
  Gauge,
  Route as RouteIcon,
  Server,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  RefreshCw,
  ExternalLink,
  Shield,
} from 'lucide-react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Card, CardHeader, CardTitle, CardContent, KpiCard } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { MethodBadge, StatusCodeBadge } from '../../components/ui/Badge'
import { StatusIndicator } from '../../components/common/StatusIndicator'
import { TrafficLineChart } from '../../components/charts/TrafficLineChart'
import { StatusPieChart } from '../../components/charts/StatusPieChart'
import { LatencyAreaChart } from '../../components/charts/LatencyAreaChart'
import { dashboardApi, DashboardOverviewResponse } from '../../api/dashboard.api'
import { formatCompactNumber, formatLatency, formatNumber, formatPercent } from '../../utils/format'

export function DashboardScreen() {
  const [timeRange, setTimeRange] = useState<'5m' | '1h' | '24h' | '7d'>('24h')
  const [data, setData] = useState<DashboardOverviewResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const navigate = useNavigate()

  const loadData = async (range: string, isManualRefresh = false) => {
    if (isManualRefresh) setIsRefreshing(true)
    else setIsLoading(true)

    try {
      const res = await dashboardApi.getOverview(range)
      setData(res)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    loadData(timeRange)
  }, [timeRange])

  if (isLoading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-muted/60 rounded-md w-1/4" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 bg-muted/50 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-80 bg-muted/40 rounded-xl lg:col-span-2" />
          <div className="h-80 bg-muted/40 rounded-xl" />
        </div>
      </div>
    )
  }

  const { kpis, trafficData, statusDistribution, latencyBreakdown, topRoutes, servicesSummary, recentAlerts } = data

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Gateway Overview"
        description="Real-time telemetry, routing performance, distributed rate limits, and service health."
        badge={
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-mono font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live Telemetry
          </div>
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(timeRange, true)}
              isLoading={isRefreshing}
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
            <Button size="sm" onClick={() => navigate('/routes')} leftIcon={<RouteIcon className="w-4 h-4" />}>
              Configure Routes
            </Button>
          </div>
        }
      />

      {/* Top 8 KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title={kpis.requestsToday.title}
          value={kpis.requestsToday.value}
          changePercent={kpis.requestsToday.changePercent}
          isPositive={kpis.requestsToday.isPositive}
          comparisonLabel={kpis.requestsToday.comparisonLabel}
          icon={<Activity className="w-4 h-4 text-primary" />}
        />
        <KpiCard
          title={kpis.requestsPerSec.title}
          value={kpis.requestsPerSec.value}
          changePercent={kpis.requestsPerSec.changePercent}
          isPositive={kpis.requestsPerSec.isPositive}
          comparisonLabel={kpis.requestsPerSec.comparisonLabel}
          icon={<Zap className="w-4 h-4 text-cyan-400" />}
        />
        <KpiCard
          title={kpis.errorRate.title}
          value={kpis.errorRate.value}
          changePercent={kpis.errorRate.changePercent}
          isPositive={kpis.errorRate.isPositive}
          comparisonLabel={kpis.errorRate.comparisonLabel}
          icon={<AlertOctagon className="w-4 h-4 text-emerald-400" />}
        />
        <KpiCard
          title={kpis.avgLatency.title}
          value={kpis.avgLatency.value}
          changePercent={kpis.avgLatency.changePercent}
          isPositive={kpis.avgLatency.isPositive}
          comparisonLabel={kpis.avgLatency.comparisonLabel}
          icon={<Clock className="w-4 h-4 text-amber-400" />}
        />
        <KpiCard
          title={kpis.p95Latency.title}
          value={kpis.p95Latency.value}
          changePercent={kpis.p95Latency.changePercent}
          isPositive={kpis.p95Latency.isPositive}
          comparisonLabel={kpis.p95Latency.comparisonLabel}
          icon={<Gauge className="w-4 h-4 text-indigo-400" />}
        />
        <KpiCard
          title={kpis.activeRoutes.title}
          value={kpis.activeRoutes.value}
          changePercent={kpis.activeRoutes.changePercent}
          isPositive={kpis.activeRoutes.isPositive}
          comparisonLabel={kpis.activeRoutes.comparisonLabel}
          icon={<RouteIcon className="w-4 h-4 text-blue-400" />}
        />
        <KpiCard
          title={kpis.healthyServices.title}
          value={kpis.healthyServices.value}
          changePercent={kpis.healthyServices.changePercent}
          isPositive={kpis.healthyServices.isPositive}
          comparisonLabel={kpis.healthyServices.comparisonLabel}
          icon={<Server className="w-4 h-4 text-emerald-500" />}
        />
        <KpiCard
          title={kpis.rateLimited.title}
          value={kpis.rateLimited.value}
          changePercent={kpis.rateLimited.changePercent}
          isPositive={kpis.rateLimited.isPositive}
          comparisonLabel={kpis.rateLimited.comparisonLabel}
          icon={<ShieldAlert className="w-4 h-4 text-rose-400" />}
        />
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Request Traffic Time-Series (2 cols) */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle>Request Traffic Throughput</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">Ingress requests categorized by HTTP status family</p>
            </div>
            {/* Time Filter Pills */}
            <div className="flex items-center p-1 rounded-lg bg-muted/60 border border-border">
              {(['5m', '1h', '24h', '7d'] as const).map((range) => (
                <button
                  key={range}
                  onClick={() => setTimeRange(range)}
                  className={`px-2.5 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer ${
                    timeRange === range
                      ? 'bg-card text-foreground font-semibold shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {range}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <TrafficLineChart data={trafficData} height={280} />
          </CardContent>
        </Card>

        {/* HTTP Status Distribution Donut */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>HTTP Status Codes</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">2xx, 3xx, 4xx, and 5xx response breakdown</p>
          </CardHeader>
          <CardContent className="pt-2">
            <StatusPieChart data={statusDistribution} height={260} />
          </CardContent>
        </Card>
      </div>

      {/* Latency Percentiles Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle>Latency Distribution (P50, P95, P99)</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Percentile round-trip duration measured at Gateway Ingress</p>
          </div>
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground">
            SLA: P99 &lt; 300ms
          </span>
        </CardHeader>
        <CardContent className="pt-2">
          <LatencyAreaChart data={latencyBreakdown} height={220} />
        </CardContent>
      </Card>

      {/* Two Columns: Top API Routes & Service Health / Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top API Routes Table */}
        <Card className="flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Top API Routes</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">Highest traffic endpoints in the last 24 hours</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/routes')}
              className="text-xs text-primary"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              All Routes
            </Button>
          </CardHeader>
          <CardContent className="p-0 flex-1">
            <div className="divide-y divide-border">
              {topRoutes.map((route) => (
                <div
                  key={route.id}
                  onClick={() => navigate('/routes')}
                  className="flex items-center justify-between p-3.5 px-5 hover:bg-muted/30 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <MethodBadge method={route.method} />
                    <div className="min-w-0">
                      <p className="text-xs font-mono font-semibold text-foreground truncate">{route.path}</p>
                      <p className="text-[11px] text-muted-foreground">{route.serviceName}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-right shrink-0">
                    <div>
                      <p className="text-xs font-mono font-medium text-foreground">{formatCompactNumber(route.requestsCount24h)}</p>
                      <p className="text-[10px] text-muted-foreground">reqs/day</p>
                    </div>
                    <div>
                      <p className="text-xs font-mono font-medium text-foreground">{formatLatency(route.avgLatencyMs)}</p>
                      <p className="text-[10px] text-muted-foreground">avg latency</p>
                    </div>
                    <span className="text-[10px] font-mono font-semibold text-emerald-500">
                      {route.errorRatePercent === 0 ? '0.00%' : `${route.errorRatePercent}% err`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Backend Services Summary & Active Alerts */}
        <div className="space-y-6 flex flex-col">
          {/* Services Health Grid */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle>Microservices Health</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">Upstream cluster status & latency</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/services')}
                className="text-xs text-primary"
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              >
                Inspect
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="grid grid-cols-2 sm:grid-cols-3 divide-x divide-y divide-border border-t border-border">
                {servicesSummary.map((srv) => (
                  <div
                    key={srv.id}
                    onClick={() => navigate('/services')}
                    className="p-3.5 hover:bg-muted/30 transition-colors cursor-pointer space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground truncate">{srv.name}</span>
                      <StatusIndicator status={srv.status} showText={false} size="sm" />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground pt-1">
                      <span>{formatLatency(srv.avgLatencyMs)}</span>
                      <span>{formatCompactNumber(srv.requestsCount24h)} req</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Recent Alerts Feed */}
          <Card className="flex-1">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle>Active Incident Alerts</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">Threshold violations detected by observability daemon</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/alerts')}
                className="text-xs text-primary"
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              >
                Alerts Center
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border border-t border-border">
                {recentAlerts.map((alt) => (
                  <div
                    key={alt.id}
                    onClick={() => navigate('/alerts')}
                    className="p-3 px-5 hover:bg-muted/30 transition-colors cursor-pointer flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-semibold text-foreground truncate">{alt.title}</p>
                      <p className="text-[11px] font-mono text-muted-foreground">{alt.condition}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                          alt.severity === 'CRITICAL'
                            ? 'bg-rose-500/20 text-rose-500'
                            : 'bg-amber-500/20 text-amber-500'
                        }`}
                      >
                        {alt.severity}
                      </span>
                      <span className="text-[10px] text-muted-foreground">{alt.triggeredAt}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
