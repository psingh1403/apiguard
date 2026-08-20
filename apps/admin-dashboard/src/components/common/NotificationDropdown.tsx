import React, { useState, useRef, useEffect } from 'react'
import { Bell, AlertTriangle, AlertCircle, Info, CheckCircle2, ArrowRight } from 'lucide-react'
import { mockAlertIncidents } from '../../mocks/alerts.mock'
import { useNavigate } from 'react-router-dom'

export function NotificationDropdown() {
  const [isOpen, setIsOpen] = useState(false)
  const [incidents, setIncidents] = useState(mockAlertIncidents)
  const ref = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const activeCount = incidents.filter((i) => i.status === 'FIRING').length

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors cursor-pointer"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4" />
        {activeCount > 0 && (
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-background animate-pulse" />
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-border bg-card p-0 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-100 overflow-hidden text-card-foreground">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">Incident Notifications</span>
              {activeCount > 0 && (
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-500 font-bold">
                  {activeCount} Firing
                </span>
              )}
            </div>
            <button
              onClick={() => {
                setIncidents((prev) => prev.map((i) => ({ ...i, status: 'ACKNOWLEDGED' })))
              }}
              className="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Mark all read
            </button>
          </div>

          <div className="divide-y divide-border max-h-80 overflow-y-auto">
            {incidents.slice(0, 4).map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  setIsOpen(false)
                  navigate('/alerts')
                }}
                className="p-3 hover:bg-muted/40 transition-colors cursor-pointer flex items-start gap-3"
              >
                <div className="mt-0.5 shrink-0">
                  {item.severity === 'CRITICAL' ? (
                    <AlertCircle className="w-4 h-4 text-rose-500" />
                  ) : item.severity === 'WARNING' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                  ) : (
                    <Info className="w-4 h-4 text-blue-500" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-semibold text-foreground truncate">{item.title}</p>
                    <span className="text-[10px] text-muted-foreground shrink-0">{item.triggeredAt}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">{item.description}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-[10px] font-mono px-1.5 rounded bg-muted text-foreground">
                      {item.serviceName}
                    </span>
                    <span className="text-[10px] font-mono text-muted-foreground">{item.condition}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-2.5 border-t border-border bg-muted/20 text-center">
            <button
              onClick={() => {
                setIsOpen(false)
                navigate('/alerts')
              }}
              className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View all alert incidents <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
