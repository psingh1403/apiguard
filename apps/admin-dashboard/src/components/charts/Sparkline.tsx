import React from 'react'
import { ResponsiveContainer, LineChart, Line } from 'recharts'

export interface SparklineProps {
  data: number[]
  color?: string
  width?: number | string
  height?: number
}

export function Sparkline({ data, color = '#3b82f6', width = 70, height = 24 }: SparklineProps) {
  const chartData = data.map((val, idx) => ({ idx, val }))

  return (
    <div style={{ width, height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <Line
            type="monotone"
            dataKey="val"
            stroke={color}
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
