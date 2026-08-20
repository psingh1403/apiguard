import React from 'react'
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts'
import { formatNumber } from '../../utils/format'

export interface StatusPieChartProps {
  data: Array<{ name?: string; statusGroup?: string; value?: number; count?: number; percentage?: number; color?: string }>
  height?: number
}

export function StatusPieChart({ data, height = 240 }: StatusPieChartProps) {
  const chartData = data.map((d) => ({
    name: d.name || d.statusGroup || '',
    value: d.value ?? d.count ?? 0,
    color: d.color || '#3b82f6',
    percentage: d.percentage,
  }))

  return (
    <div className="w-full flex items-center justify-center" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Tooltip
            contentStyle={{
              backgroundColor: 'hsl(var(--card))',
              borderColor: 'hsl(var(--border))',
              borderRadius: '8px',
              color: 'hsl(var(--card-foreground))',
              fontSize: '12px',
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)',
            }}
            formatter={(val: any, name: any, item: any) => [
              `${formatNumber(Number(val))} reqs (${item?.payload?.percentage?.toFixed(2) || '0'}%)`,
              name,
            ]}
          />
          <Legend
            layout="horizontal"
            verticalAlign="bottom"
            align="center"
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
            formatter={(value) => <span className="text-muted-foreground">{value}</span>}
          />
          <Pie
            data={chartData}
            cx="50%"
            cy="45%"
            innerRadius={55}
            outerRadius={80}
            paddingAngle={3}
            dataKey="value"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
