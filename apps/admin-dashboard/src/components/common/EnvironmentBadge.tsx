import React, { useState, useRef, useEffect } from 'react'
import { useEnvironment } from '../../hooks/useEnvironment'
import { Environment } from '../../types/common.types'
import { ChevronDown, Check, Server } from 'lucide-react'

export function EnvironmentBadge() {
  const { environment, setEnvironment } = useEnvironment()
  const [isOpen, setIsOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const options: { id: Environment; label: string; dot: string; color: string }[] = [
    { id: 'production', label: 'Production', dot: 'bg-emerald-500', color: 'text-emerald-500' },
    { id: 'staging', label: 'Staging', dot: 'bg-amber-500', color: 'text-amber-500' },
    { id: 'development', label: 'Development', dot: 'bg-blue-500', color: 'text-blue-500' },
  ]

  const current = options.find((o) => o.id === environment) || options[0]

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-2.5 py-1 rounded-md border border-border bg-card/80 hover:bg-muted/80 text-xs font-mono font-medium transition-colors cursor-pointer"
      >
        <span className={`w-2 h-2 rounded-full ${current.dot} animate-pulse-subtle`} />
        <span className="text-foreground capitalize">{current.label}</span>
        <ChevronDown className="w-3 h-3 text-muted-foreground ml-0.5" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-44 rounded-lg border border-border bg-card p-1 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-2 py-1.5 text-[10px] uppercase tracking-wider font-semibold text-muted-foreground border-b border-border mb-1 flex items-center gap-1.5">
            <Server className="w-3 h-3" /> Select Cluster
          </div>
          {options.map((opt) => (
            <button
              key={opt.id}
              onClick={() => {
                setEnvironment(opt.id)
                setIsOpen(false)
              }}
              className="flex items-center justify-between w-full px-2.5 py-1.5 text-xs rounded-md text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                <span>{opt.label}</span>
              </div>
              {environment === opt.id && <Check className="w-3.5 h-3.5 text-primary" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
