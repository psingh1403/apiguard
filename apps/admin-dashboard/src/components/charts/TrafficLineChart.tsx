import React from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts'
import { formatCompactNumber, formatNumber } from '../../utils/format'

export interface TrafficDataPoint {
  time?: string
  timestamp?: string
  total?: number
  totalRequests?: number
  success?: number
  successRequests?: number
  clientErrors?: number
  clientErrorRequests?: number
  serverErrors?: number
  serverErrorRequests?: number
  rateLimitedRequests?: number
}

export interface TrafficLineChartProps {
  data: TrafficDataPoint[]
  height?: number
  showLegend?: boolean
}

export function TrafficLineChart({ data, height = 300, showLegend = true }: TrafficLineChartProps) {
  // Normalize fields between formats
  const normalizedData = data.map((d) => ({
    time: d.time || d.timestamp || '',
    total: d.total ?? d.totalRequests ?? 0,
    success: d.success ?? d.successRequests ?? 0,
    clientErrors: d.clientErrors ?? d.clientErrorRequests ?? 0,
    serverErrors: d.serverErrors ?? d.serverErrorRequests ?? 0,
  }))

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={normalizedData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorSuccess" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="colorClientErr" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="colorServerErr" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} opacity={0.6} />
          <XAxis
            dataKey="time"
            stroke="hsl(var(--muted-foreground))"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="hsl(var(--muted-foreground))"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(val) => formatCompactNumber(val)}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'hsl(var(--card))',
              borderColor: 'hsl(var(--border))',
              borderRadius: '8px',
              color: 'hsl(var(--card-foreground))',
              fontSize: '12px',
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)',
            }}
            formatter={(value: any, name: any) => [
              formatNumber(Number(value)),
              name === 'success'
                ? '2xx Success'
                : name === 'clientErrors'
                ? '4xx Client Errors'
                : name === 'serverErrors'
                ? '5xx Server Errors'
                : name,
            ]}
          />
          {showLegend && (
            <Legend
              verticalAlign="top"
              align="right"
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: '11px', paddingBottom: '10px' }}
              formatter={(value) => (
                <span className="text-muted-foreground">
                  {value === 'success'
                    ? '2xx Success'
                    : value === 'clientErrors'
                    ? '4xx Client Error'
                    : value === 'serverErrors'
                    ? '5xx Server Error'
                    : value}
                </span>
              )}
            />
          )}
          <Area
            type="monotone"
            dataKey="success"
            stroke="#10b981"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#colorSuccess)"
          />
          <Area
            type="monotone"
            dataKey="clientErrors"
            stroke="#f59e0b"
            strokeWidth={1.5}
            fillOpacity={1}
            fill="url(#colorClientErr)"
          />
          <Area
            type="monotone"
            dataKey="serverErrors"
            stroke="#ef4444"
            strokeWidth={1.5}
            fillOpacity={1}
            fill="url(#colorServerErr)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
