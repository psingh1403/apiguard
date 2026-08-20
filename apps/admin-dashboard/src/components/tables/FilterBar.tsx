import React from 'react'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { Search, X, RefreshCw } from 'lucide-react'

export interface FilterBarProps {
  searchQuery?: string
  onSearchChange?: (val: string) => void
  searchPlaceholder?: string
  children?: React.ReactNode
  onReset?: () => void
  onRefresh?: () => void
  isRefreshing?: boolean
}

export function FilterBar({
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Filter records...',
  children,
  onReset,
  onRefresh,
  isRefreshing = false,
}: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-border bg-card/60 backdrop-blur-xs">
      <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
        {onSearchChange && (
          <div className="w-full sm:w-64">
            <Input
              type="text"
              placeholder={searchPlaceholder}
              value={searchQuery || ''}
              onChange={(e) => onSearchChange(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
              rightIcon={
                searchQuery ? (
                  <button
                    onClick={() => onSearchChange('')}
                    className="cursor-pointer hover:text-foreground p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : undefined
              }
            />
          </div>
        )}
        {children}
      </div>

      <div className="flex items-center gap-2">
        {onReset && (
          <Button variant="ghost" size="sm" onClick={onReset} className="text-muted-foreground text-xs">
            Clear Filters
          </Button>
        )}
        {onRefresh && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            isLoading={isRefreshing}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        )}
      </div>
    </div>
  )
}
