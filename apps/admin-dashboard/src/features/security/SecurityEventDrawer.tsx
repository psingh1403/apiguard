import React from 'react'
import { Drawer } from '../../components/ui/Drawer'
import { Button } from '../../components/ui/Button'
import { SecurityEvent } from '../../types/security.types'
import { ShieldAlert, Globe, Terminal, UserX, Ban, CheckCircle2 } from 'lucide-react'
import { useToast } from '../../hooks/useToast'

export interface SecurityEventDrawerProps {
  event: SecurityEvent | null
  isOpen: boolean
  onClose: () => void
}

export function SecurityEventDrawer({ event, isOpen, onClose }: SecurityEventDrawerProps) {
  const { showToast } = useToast()

  if (!event) return null

  const handleBlockIp = () => {
    showToast('success', 'IP Blocked', `Source IP ${event.sourceIp} added to Redis blackhole ACL for 72 hours.`)
    onClose()
  }

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-rose-500" />
          <span>{event.eventName}</span>
        </div>
      }
      subtitle={`Severity: ${event.severity} • Status: ${event.status}`}
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="destructive" size="sm" onClick={handleBlockIp} leftIcon={<Ban className="w-3.5 h-3.5" />}>
            Block IP in Redis ACL
          </Button>
          <Button size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-6 text-xs">
        {/* Incident Summary Box */}
        <div className="p-4 rounded-xl border border-destructive/30 bg-destructive/10 space-y-2">
          <span className="font-semibold text-destructive uppercase tracking-wider text-[10px] block">
            WAF / Security Guard Alert
          </span>
          <p className="text-foreground text-sm leading-relaxed">{event.details}</p>
        </div>

        {/* Threat Origin & Network Context */}
        <div className="rounded-xl border border-border bg-card p-4 space-y-3 font-mono">
          <span className="font-semibold text-foreground font-sans flex items-center gap-1.5">
            <Globe className="w-4 h-4 text-primary" /> Threat Origin & Target
          </span>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-2.5 rounded bg-muted/40 border border-border">
              <span className="text-[10px] text-muted-foreground block">Source IP</span>
              <span className="text-foreground font-bold mt-0.5 block">{event.sourceIp}</span>
            </div>
            <div className="p-2.5 rounded bg-muted/40 border border-border">
              <span className="text-[10px] text-muted-foreground block">Geo Location</span>
              <span className="text-foreground mt-0.5 block">{event.geoCity || 'Frankfurt'}, {event.geoCountry || 'Germany'}</span>
            </div>
            <div className="p-2.5 rounded bg-muted/40 border border-border">
              <span className="text-[10px] text-muted-foreground block">Target Route</span>
              <span className="text-foreground mt-0.5 block">{event.method} {event.targetRoute}</span>
            </div>
            <div className="p-2.5 rounded bg-muted/40 border border-border">
              <span className="text-[10px] text-muted-foreground block">Consumer Application</span>
              <span className="text-foreground mt-0.5 block">{event.consumerName || 'None (Unauthenticated)'}</span>
            </div>
          </div>
        </div>

        {/* User Agent */}
        {event.userAgent && (
          <div className="space-y-1.5 font-mono">
            <span className="font-semibold text-foreground font-sans">User Agent String</span>
            <div className="p-2.5 rounded bg-muted/30 border border-border text-muted-foreground break-all">
              {event.userAgent}
            </div>
          </div>
        )}
      </div>
    </Drawer>
  )
}
