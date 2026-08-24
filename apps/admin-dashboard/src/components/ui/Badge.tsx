import React from 'react'
import { cn } from '../../utils/cn'
import { HttpMethod } from '../../types/common.types'

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'destructive' | 'info' | 'purple'
  size?: 'sm' | 'md'
}

export function Badge({ className, variant = 'default', size = 'md', children, ...props }: BadgeProps) {
  const variants = {
    default: 'bg-primary/15 text-primary border-primary/25',
    secondary: 'bg-secondary text-secondary-foreground border-border',
    outline: 'border-border text-foreground bg-transparent',
    success: 'bg-success/15 text-success border-success/30',
    warning: 'bg-warning/15 text-warning border-warning/30',
    destructive: 'bg-destructive/15 text-destructive border-destructive/30',
    info: 'bg-info/15 text-info border-info/30',
    purple: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  }

  const sizes = {
    sm: 'text-[10px] px-1.5 py-0.5 font-medium',
    md: 'text-xs px-2.5 py-0.5 font-semibold',
  }

  return (
    <div
      className={cn(
        'inline-flex items-center gap-1 rounded-full border transition-colors select-none font-mono',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

/**
 * MethodBadge specifically for HTTP methods (GET: green/blue, POST: indigo, PUT: amber, DELETE: red, PATCH: purple)
 */
export function MethodBadge({ method }: { method: HttpMethod | string }) {
  const m = method.toUpperCase()
  const styles: Record<string, string> = {
    GET: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
    POST: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
    PUT: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
    PATCH: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30',
    DELETE: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
    OPTIONS: 'bg-gray-500/15 text-gray-400 border-gray-500/30',
    HEAD: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
    ALL: 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center font-mono font-bold text-[11px] px-2 py-0.5 rounded border min-w-[54px]',
        styles[m] || styles.GET
      )}
    >
      {m}
    </span>
  )
}

/**
 * StatusCodeBadge (200: green, 300: cyan, 400: amber, 500: red)
 */
export function StatusCodeBadge({ code }: { code: number }) {
  let style = 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
  if (code >= 300 && code < 400) {
    style = 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30'
  } else if (code >= 400 && code < 500) {
    style = 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
  } else if (code >= 500) {
    style = 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
  }

  return (
    <span
      className={cn(
        'inline-flex items-center font-mono font-bold text-xs px-2 py-0.5 rounded border',
        style
      )}
    >
      {code}
    </span>
  )
}
