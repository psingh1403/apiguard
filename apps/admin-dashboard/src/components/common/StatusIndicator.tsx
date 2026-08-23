import React from 'react'
import { cn } from '../../utils/cn'
import { HealthStatus } from '../../types/common.types'

export interface StatusIndicatorProps {
  status: HealthStatus | 'healthy' | 'degraded' | 'down' | 'active' | 'inactive' | 'firing' | 'warning' | 'critical'
  label?: string
  showText?: boolean
  size?: 'sm' | 'md'
  className?: string
}

export function StatusIndicator({
  status,
  label,
  showText = true,
  size = 'md',
  className,
}: StatusIndicatorProps) {
  const s = status.toLowerCase()

  let dotColor = 'bg-emerald-500'
  let ringColor = 'bg-emerald-500/20 ring-emerald-500/30'
  let text = label || 'Healthy'
  let textColor = 'text-emerald-600 dark:text-emerald-400'

  if (s === 'degraded' || s === 'warning') {
    dotColor = 'bg-amber-500'
    ringColor = 'bg-amber-500/20 ring-amber-500/30'
    text = label || 'Degraded'
    textColor = 'text-amber-600 dark:text-amber-400'
  } else if (s === 'down' || s === 'critical' || s === 'firing' || s === 'inactive') {
    dotColor = 'bg-rose-500'
    ringColor = 'bg-rose-500/20 ring-rose-500/30'
    text = label || (s === 'inactive' ? 'Inactive' : 'Down')
    textColor = 'text-rose-600 dark:text-rose-400'
  } else if (s === 'active') {
    text = label || 'Active'
  }

  const dotSizes = {
    sm: 'w-1.5 h-1.5',
    md: 'w-2 h-2',
  }

  return (
    <div className={cn('inline-flex items-center gap-2 select-none', className)}>
      <span className="relative flex items-center justify-center">
        <span className={cn('absolute inline-flex h-full w-full rounded-full animate-ping opacity-75', ringColor)} />
        <span className={cn('relative inline-flex rounded-full', dotColor, dotSizes[size])} />
      </span>
      {showText && <span className={cn('font-mono font-medium text-xs', textColor)}>{text}</span>}
    </div>
  )
}
