export interface KpiCardData {
  title: string
  value: string | number
  numericValue: number
  changePercent: number
  isPositive: boolean
  comparisonLabel: string
  sparklineData: number[]
}

export const mockDashboardKpis: Record<string, KpiCardData> = {
  requestsToday: {
    title: 'Requests Today',
    value: '1,284,321',
    numericValue: 1284321,
    changePercent: 12.4,
    isPositive: true,
    comparisonLabel: 'vs yesterday',
    sparklineData: [45, 52, 49, 60, 58, 65, 72, 68, 78, 85, 92, 100],
  },
  requestsPerSec: {
    title: 'Requests / Second',
    value: '1,420 rps',
    numericValue: 1420,
    changePercent: 5.1,
    isPositive: true,
    comparisonLabel: 'vs last hour',
    sparklineData: [1200, 1250, 1310, 1280, 1340, 1390, 1420],
  },
  errorRate: {
    title: 'Error Rate',
    value: '0.08%',
    numericValue: 0.08,
    changePercent: -0.02,
    isPositive: true, // Dropping error rate is good
    comparisonLabel: 'vs 24h avg (0.10%)',
    sparklineData: [0.14, 0.12, 0.11, 0.15, 0.09, 0.08, 0.08],
  },
  avgLatency: {
    title: 'Average Latency',
    value: '42ms',
    numericValue: 42,
    changePercent: -3.2,
    isPositive: true, // Lower latency is good
    comparisonLabel: 'vs yesterday (45ms)',
    sparklineData: [48, 46, 45, 43, 44, 42, 42],
  },
  p95Latency: {
    title: 'P95 Latency',
    value: '128ms',
    numericValue: 128,
    changePercent: 0.0,
    isPositive: true,
    comparisonLabel: 'SLA target: < 200ms',
    sparklineData: [135, 132, 129, 130, 128, 128, 128],
  },
  activeRoutes: {
    title: 'Active Routes',
    value: '34',
    numericValue: 34,
    changePercent: 13.3,
    isPositive: true,
    comparisonLabel: '+4 added this week',
    sparklineData: [28, 28, 30, 30, 32, 34, 34],
  },
  healthyServices: {
    title: 'Healthy Services',
    value: '6 / 6',
    numericValue: 6,
    changePercent: 100,
    isPositive: true,
    comparisonLabel: 'All upstreams operational',
    sparklineData: [6, 6, 6, 6, 6, 6, 6],
  },
  rateLimited: {
    title: 'Rate-Limited Requests',
    value: '23,421',
    numericValue: 23421,
    changePercent: 8.4,
    isPositive: false,
    comparisonLabel: '429 status returned',
    sparklineData: [1800, 2100, 1950, 2400, 2800, 3100, 2900],
  },
}

export const mockDashboardTrafficData: { [key: string]: Array<{ time: string; total: number; success: number; clientErrors: number; serverErrors: number; latency: number }> } = {
  '5m': [
    { time: '02:55', total: 1380, success: 1362, clientErrors: 16, serverErrors: 2, latency: 41 },
    { time: '02:56', total: 1410, success: 1395, clientErrors: 14, serverErrors: 1, latency: 42 },
    { time: '02:57', total: 1395, success: 1380, clientErrors: 15, serverErrors: 0, latency: 40 },
    { time: '02:58', total: 1440, success: 1422, clientErrors: 17, serverErrors: 1, latency: 43 },
    { time: '02:59', total: 1420, success: 1404, clientErrors: 15, serverErrors: 1, latency: 42 },
  ],
  '1h': [
    { time: '02:00', total: 78200, success: 77450, clientErrors: 710, serverErrors: 40, latency: 44 },
    { time: '02:15', total: 81400, success: 80620, clientErrors: 730, serverErrors: 50, latency: 43 },
    { time: '02:30', total: 84900, success: 84100, clientErrors: 760, serverErrors: 40, latency: 42 },
    { time: '02:45', total: 86200, success: 85410, clientErrors: 750, serverErrors: 40, latency: 41 },
    { time: '03:00', total: 85200, success: 84420, clientErrors: 740, serverErrors: 40, latency: 42 },
  ],
  '24h': [
    { time: '04:00', total: 32000, success: 31750, clientErrors: 240, serverErrors: 10, latency: 38 },
    { time: '08:00', total: 68000, success: 67420, clientErrors: 550, serverErrors: 30, latency: 41 },
    { time: '12:00', total: 142000, success: 140800, clientErrors: 1120, serverErrors: 80, latency: 46 },
    { time: '16:00', total: 165000, success: 163600, clientErrors: 1310, serverErrors: 90, latency: 45 },
    { time: '20:00', total: 128000, success: 126900, clientErrors: 1040, serverErrors: 60, latency: 42 },
    { time: '00:00', total: 54000, success: 53580, clientErrors: 400, serverErrors: 20, latency: 39 },
  ],
  '7d': [
    { time: 'Mon', total: 1120000, success: 1111000, clientErrors: 8400, serverErrors: 600, latency: 43 },
    { time: 'Tue', total: 1180000, success: 1170800, clientErrors: 8600, serverErrors: 600, latency: 42 },
    { time: 'Wed', total: 1240000, success: 1230100, clientErrors: 9200, serverErrors: 700, latency: 44 },
    { time: 'Thu', total: 1260000, success: 1250200, clientErrors: 9100, serverErrors: 700, latency: 43 },
    { time: 'Fri', total: 1310000, success: 1299800, clientErrors: 9400, serverErrors: 800, latency: 45 },
    { time: 'Sat', total: 980000, success: 973200, clientErrors: 6400, serverErrors: 400, latency: 39 },
    { time: 'Sun', total: 1020000, success: 1012800, clientErrors: 6800, serverErrors: 400, latency: 40 },
  ],
}

export const mockDashboardStatusDistribution = [
  { name: '2xx Success', value: 1260400, percentage: 98.14, color: '#10b981' },
  { name: '3xx Redirect', value: 14200, percentage: 1.11, color: '#0ea5e9' },
  { name: '4xx Client Error', value: 8700, percentage: 0.68, color: '#f59e0b' },
  { name: '5xx Server Error', value: 1021, percentage: 0.08, color: '#ef4444' },
]

export const mockDashboardLatencyBreakdown = [
  { time: '00:00', p50: 34, p95: 112, p99: 210 },
  { time: '04:00', p50: 32, p95: 108, p99: 198 },
  { time: '08:00', p50: 38, p95: 118, p99: 224 },
  { time: '12:00', p50: 44, p95: 134, p99: 256 },
  { time: '16:00', p50: 45, p95: 132, p99: 248 },
  { time: '20:00', p50: 39, p95: 122, p99: 230 },
  { time: 'Now', p50: 36, p95: 128, p99: 243 },
]
