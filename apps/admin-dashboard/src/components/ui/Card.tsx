import React from 'react'
import { cn } from '../../utils/cn'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverEffect?: boolean
}

export function Card({ className, hoverEffect = false, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-card text-card-foreground shadow-xs transition-all duration-150',
        hoverEffect && 'hover:border-primary/40 hover:shadow-md hover:-translate-y-0.5',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex flex-col space-y-1.5 p-5 pb-3', className)} {...props}>
      {children}
    </div>
  )
}

export function CardTitle({ className, children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn('text-sm font-semibold tracking-tight text-foreground flex items-center justify-between', className)} {...props}>
      {children}
    </h3>
  )
}

export function CardDescription({ className, children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('text-xs text-muted-foreground', className)} {...props}>
      {children}
    </p>
  )
}

export function CardContent({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('p-5 pt-0', className)} {...props}>
      {children}
    </div>
  )
}

export function CardFooter({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex items-center p-5 pt-0 text-xs text-muted-foreground border-t border-border mt-4', className)} {...props}>
      {children}
    </div>
  )
}

/**
 * Technical KPI Card for developer metrics
 */
export interface KpiCardProps {
  title: string
  value: string | number
  changePercent?: number
  isPositive?: boolean
  comparisonLabel?: string
  icon?: React.ReactNode
  badgeText?: string
  className?: string
}

export function KpiCard({
  title,
  value,
  changePercent,
  isPositive,
  comparisonLabel,
  icon,
  badgeText,
  className,
}: KpiCardProps) {
  return (
    <Card className={cn('p-4 flex flex-col justify-between', className)}>
      <div className="flex items-center justify-between text-muted-foreground mb-2">
        <span className="text-xs font-medium uppercase tracking-wider">{title}</span>
        {icon && <div className="p-1.5 rounded-md bg-secondary/80 text-foreground">{icon}</div>}
      </div>

      <div className="flex items-baseline justify-between mt-1">
        <div className="text-2xl font-bold font-mono tracking-tight text-foreground">{value}</div>
        {badgeText && (
          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
            {badgeText}
          </span>
        )}
      </div>

      {(changePercent !== undefined || comparisonLabel) && (
        <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-border/60 text-xs">
          {changePercent !== undefined && (
            <span
              className={cn(
                'inline-flex items-center font-mono font-medium text-[11px] gap-0.5',
                changePercent === 0
                  ? 'text-muted-foreground'
                  : isPositive
                  ? 'text-emerald-500'
                  : 'text-rose-500'
              )}
            >
              {changePercent > 0 ? (
                <TrendingUp className="w-3 h-3" />
              ) : changePercent < 0 ? (
                <TrendingDown className="w-3 h-3" />
              ) : (
                <Minus className="w-3 h-3" />
              )}
              {changePercent > 0 ? `+${changePercent}%` : `${changePercent}%`}
            </span>
          )}
          {comparisonLabel && (
            <span className="text-muted-foreground text-[11px] truncate">{comparisonLabel}</span>
          )}
        </div>
      )}
    </Card>
  )
}
