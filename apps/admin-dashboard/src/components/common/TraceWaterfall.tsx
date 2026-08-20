import React from 'react'
import { TimingBreakdown } from '../../types/log.types'
import { formatLatency } from '../../utils/format'

export interface TraceWaterfallProps {
  timing: TimingBreakdown
}

export function TraceWaterfall({ timing }: TraceWaterfallProps) {
  const total = timing.totalMs || 1

  const stages = [
    { name: '1. JWT & Auth Verification', ms: timing.authMs, color: 'bg-indigo-500', barColor: '#6366f1' },
    { name: '2. Sliding Rate Limit Check', ms: timing.rateLimitMs, color: 'bg-amber-500', barColor: '#f59e0b' },
    { name: '3. Gateway Ingress & Header Transforms', ms: timing.routingMs, color: 'bg-cyan-500', barColor: '#06b6d4' },
    { name: '4. Upstream Microservice Response', ms: timing.backendMs, color: 'bg-emerald-500', barColor: '#10b981' },
  ]

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between border-b border-border pb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
          Gateway Processing Waterfall
        </span>
        <span className="font-mono text-xs font-bold text-foreground">
          Total: {formatLatency(timing.totalMs)}
        </span>
      </div>

      {/* Stacked Visual Bar */}
      <div className="h-3 w-full rounded-full bg-muted/60 overflow-hidden flex">
        {stages.map((stage, idx) => {
          const widthPercent = Math.max((stage.ms / total) * 100, stage.ms > 0 ? 3 : 0)
          return (
            <div
              key={idx}
              style={{ width: `${widthPercent}%` }}
              className={`h-full ${stage.color} transition-all duration-300`}
              title={`${stage.name}: ${formatLatency(stage.ms)}`}
            />
          )
        })}
      </div>

      {/* Stage Breakdown Rows */}
      <div className="space-y-2 pt-1 text-xs">
        {stages.map((stage, idx) => {
          const percent = ((stage.ms / total) * 100).toFixed(1)
          return (
            <div key={idx} className="flex items-center justify-between py-1 border-b border-border/40 last:border-0">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${stage.color} shrink-0`} />
                <span className="text-muted-foreground">{stage.name}</span>
              </div>
              <div className="flex items-center gap-3 font-mono">
                <span className="text-foreground font-semibold">{formatLatency(stage.ms)}</span>
                <span className="text-muted-foreground text-[11px] w-12 text-right">({percent}%)</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
