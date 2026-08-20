import React, { useState } from 'react'
import { Drawer } from '../../components/ui/Drawer'
import { Button } from '../../components/ui/Button'
import { MethodBadge, StatusCodeBadge } from '../../components/ui/Badge'
import { Route } from '../../types/route.types'
import { formatCompactNumber, formatLatency } from '../../utils/format'
import { Check, Copy, Play, Shield, Cpu, RefreshCw, Trash2, Power } from 'lucide-react'
import { useToast } from '../../hooks/useToast'

export interface RouteDetailsDrawerProps {
  route: Route | null
  isOpen: boolean
  onClose: () => void
  onToggle: (id: string, enabled: boolean) => void
  onDelete: (id: string) => void
}

export function RouteDetailsDrawer({
  route,
  isOpen,
  onClose,
  onToggle,
  onDelete,
}: RouteDetailsDrawerProps) {
  const { showToast } = useToast()
  const [copied, setCopied] = useState(false)
  const [testResponse, setTestResponse] = useState<any>(null)
  const [isTesting, setIsTesting] = useState(false)

  if (!route) return null

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    showToast('info', 'Copied to Clipboard', text)
  }

  const handleTestEndpoint = () => {
    setIsTesting(true)
    setTimeout(() => {
      setIsTesting(false)
      setTestResponse({
        status: 200,
        statusText: 'OK',
        latency: route.avgLatencyMs || 34,
        headers: {
          'x-request-id': `req_${Math.random().toString(36).substr(2, 12)}`,
          'x-ratelimit-remaining': '498',
          'content-type': 'application/json; charset=utf-8',
        },
        data: {
          success: true,
          message: `Endpoint ${route.path} executed successfully via APIGuard Gateway.`,
          upstream: route.serviceName,
          timestamp: new Date().toISOString(),
        },
      })
      showToast('success', 'Sandbox Test Passed', `200 OK received in ${route.avgLatencyMs || 34}ms`)
    }, 400)
  }

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2 font-mono">
          <MethodBadge method={route.method} />
          <span className="text-foreground">{route.path}</span>
        </div>
      }
      subtitle={route.name}
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              onDelete(route.id)
              onClose()
            }}
            leftIcon={<Trash2 className="w-3.5 h-3.5" />}
          >
            Delete Route
          </Button>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onToggle(route.id, !route.enabled)}
              leftIcon={<Power className="w-3.5 h-3.5" />}
            >
              {route.enabled ? 'Disable Route' : 'Enable Route'}
            </Button>
            <Button size="sm" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Top Operational Metrics */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-lg bg-muted/30 border border-border">
            <span className="text-[10px] uppercase font-mono text-muted-foreground">Requests (24h)</span>
            <p className="text-lg font-bold font-mono text-foreground mt-0.5">
              {formatCompactNumber(route.requestsCount24h)}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-muted/30 border border-border">
            <span className="text-[10px] uppercase font-mono text-muted-foreground">Avg Latency</span>
            <p className="text-lg font-bold font-mono text-foreground mt-0.5">
              {formatLatency(route.avgLatencyMs)}
            </p>
          </div>
          <div className="p-3 rounded-lg bg-muted/30 border border-border">
            <span className="text-[10px] uppercase font-mono text-muted-foreground">Error Rate</span>
            <p className="text-lg font-bold font-mono text-emerald-500 mt-0.5">
              {route.errorRatePercent}%
            </p>
          </div>
        </div>

        {/* Configuration Details Table */}
        <div className="rounded-lg border border-border overflow-hidden text-xs">
          <div className="px-4 py-2.5 bg-muted/40 font-semibold text-foreground border-b border-border">
            Gateway Configuration
          </div>
          <div className="divide-y divide-border font-mono">
            <div className="flex items-center justify-between p-3">
              <span className="text-muted-foreground">Target Service</span>
              <span className="text-foreground font-semibold">{route.serviceName}</span>
            </div>
            <div className="flex items-center justify-between p-3">
              <span className="text-muted-foreground">Upstream Target URL</span>
              <div className="flex items-center gap-1.5">
                <span className="text-foreground">{route.targetUrl}</span>
                <button
                  onClick={() => handleCopy(route.targetUrl)}
                  className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between p-3">
              <span className="text-muted-foreground">Authentication Policy</span>
              <span className="text-foreground font-bold">{route.authType}</span>
            </div>
            <div className="flex items-center justify-between p-3">
              <span className="text-muted-foreground">Rate Limiting</span>
              <span className="text-foreground">{route.rateLimitFormatted || 'Inherited Global'}</span>
            </div>
            <div className="flex items-center justify-between p-3">
              <span className="text-muted-foreground">Timeout / Max Retries</span>
              <span className="text-foreground">{route.timeoutMs}ms / {route.retryCount} retries</span>
            </div>
            <div className="flex items-center justify-between p-3">
              <span className="text-muted-foreground">CORS Policy</span>
              <span className="text-foreground">{route.corsEnabled ? 'Enabled (*)' : 'Disabled'}</span>
            </div>
          </div>
        </div>

        {/* Installed Gateway Plugins */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-foreground">Active Gateway Plugins</span>
          <div className="space-y-1.5">
            {route.plugins?.map((plugin) => (
              <div
                key={plugin.id}
                className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-card text-xs"
              >
                <div className="flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5 text-primary" />
                  <span className="font-medium text-foreground">{plugin.name}</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-semibold">
                  ACTIVE
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Test Endpoint Sandbox */}
        <div className="space-y-3 p-4 rounded-xl border border-border bg-muted/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-primary" /> Test Sandbox
            </span>
            <Button
              size="sm"
              onClick={handleTestEndpoint}
              isLoading={isTesting}
              leftIcon={<Play className="w-3 h-3" />}
            >
              Send Request
            </Button>
          </div>
          <div className="font-mono text-xs p-2 rounded bg-card border border-border text-foreground flex items-center justify-between">
            <span>{route.method} https://api.apiguard.dev{route.path}</span>
            <span className="text-muted-foreground text-[10px]">Auth: {route.authType}</span>
          </div>

          {testResponse && (
            <div className="space-y-2 mt-3 animate-in fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <StatusCodeBadge code={testResponse.status} />
                  <span className="text-xs font-mono font-medium text-foreground">{testResponse.statusText}</span>
                </div>
                <span className="text-xs font-mono text-muted-foreground">{testResponse.latency}ms</span>
              </div>
              <pre className="p-3 rounded-lg bg-background border border-border font-mono text-[11px] text-foreground overflow-x-auto">
                {JSON.stringify(testResponse.data, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </Drawer>
  )
}
