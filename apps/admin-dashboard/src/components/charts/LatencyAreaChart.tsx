import React from 'react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts'
import { formatLatency } from '../../utils/format'

export interface LatencyPoint {
  time?: string
  timestamp?: string
  p50: number
  p90?: number
  p95: number
  p99: number
}

export interface LatencyAreaChartProps {
  data: LatencyPoint[]
  height?: number
}

export function LatencyAreaChart({ data, height = 260 }: LatencyAreaChartProps) {
  const chartData = data.map((d) => ({
    time: d.time || d.timestamp || '',
    p50: d.p50,
    p90: d.p90,
    p95: d.p95,
    p99: d.p99,
  }))

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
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
            tickFormatter={(val) => `${val}ms`}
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
            formatter={(value: any, name: any) => [formatLatency(Number(value)), name.toUpperCase()]}
          />
          <Legend
            verticalAlign="top"
            align="right"
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: '11px', paddingBottom: '10px' }}
            formatter={(value) => <span className="text-muted-foreground">{value.toUpperCase()}</span>}
          />
          <Line
            type="monotone"
            dataKey="p50"
            stroke="#10b981"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
          {chartData[0]?.p90 !== undefined && (
            <Line
              type="monotone"
              dataKey="p90"
              stroke="#0ea5e9"
              strokeWidth={1.5}
              strokeDasharray="3 3"
              dot={false}
            />
          )}
          <Line
            type="monotone"
            dataKey="p95"
            stroke="#f59e0b"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
          <Line
            type="monotone"
            dataKey="p99"
            stroke="#ef4444"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
