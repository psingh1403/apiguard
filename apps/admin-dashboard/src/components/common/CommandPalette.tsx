import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  LayoutDashboard,
  Route as RouteIcon,
  Server,
  BarChart3,
  FileText,
  ShieldAlert,
  Users,
  Lock,
  Activity,
  Bell,
  Settings,
  BookOpen,
  ExternalLink,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { mockRoutes } from '../../mocks/routes.mock'
import { mockBackendServices } from '../../mocks/services.mock'
import { mockConsumers } from '../../mocks/consumers.mock'

export interface CommandPaletteProps {
  isOpen: boolean
  onClose: () => void
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const { hasRole } = useAuth()

  useEffect(() => {
    if (isOpen) setQuery('')
  }, [isOpen])

  const allNavItems = [
    { label: 'Overview Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'API Catalog & Documentation', path: '/apis', icon: BookOpen },
    { label: 'API Gateway Routes', path: '/routes', icon: RouteIcon, roles: ['admin', 'operator'] },
    { label: 'Backend Microservices', path: '/services', icon: Server, roles: ['admin', 'operator'] },
    { label: 'API Traffic Analytics', path: '/analytics', icon: BarChart3, roles: ['admin', 'operator', 'auditor'] },
    { label: 'Request Logs Explorer', path: '/logs', icon: FileText, roles: ['admin', 'operator', 'auditor'] },
    { label: 'Rate Limiting Policies', path: '/rate-limits', icon: ShieldAlert, roles: ['admin', 'operator'] },
    { label: 'Consumers & API Keys', path: '/consumers', icon: Users, roles: ['admin', 'operator'] },
    { label: 'Security & Threat Center', path: '/security', icon: Lock, roles: ['admin', 'operator', 'auditor'] },
    { label: 'Observability & System Health', path: '/observability', icon: Activity, roles: ['admin', 'operator', 'auditor'] },
    { label: 'Incident Alerts', path: '/alerts', icon: Bell, roles: ['admin', 'operator', 'auditor'] },
    { label: 'Admin User Management', path: '/users', icon: Users, roles: ['admin', 'operator'] },
    { label: 'Gateway Settings', path: '/settings', icon: Settings, roles: ['admin'] },
  ]

  const navItems = allNavItems.filter((i) => (i.roles ? hasRole(i.roles) : true))

  const q = query.toLowerCase()

  const canManageGateway = hasRole(['admin', 'operator'])

  const routeResults = query && canManageGateway
    ? mockRoutes
        .filter((r) => r.path.toLowerCase().includes(q) || r.name.toLowerCase().includes(q))
        .map((r) => ({
          label: `${r.method} ${r.path}`,
          sub: `${r.name} • ${r.serviceName}`,
          path: '/routes',
          icon: RouteIcon,
        }))
    : []

  const serviceResults = query && canManageGateway
    ? mockBackendServices
        .filter((s) => s.name.toLowerCase().includes(q) || s.slug.toLowerCase().includes(q))
        .map((s) => ({
          label: s.name,
          sub: `${s.baseUrl} • ${s.status.toUpperCase()}`,
          path: '/services',
          icon: Server,
        }))
    : []

  const consumerResults = query && canManageGateway
    ? mockConsumers
        .filter((c) => c.name.toLowerCase().includes(q) || c.tier.toLowerCase().includes(q))
        .map((c) => ({
          label: c.name,
          sub: `${c.tier} Tier • ${c.requestsCount24h.toLocaleString()} reqs`,
          path: '/consumers',
          icon: Users,
        }))
    : []

  const filteredNavItems = query ? navItems.filter((i) => i.label.toLowerCase().includes(q)) : navItems

  if (!isOpen) return null

  const handleSelect = (path: string) => {
    navigate(path)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity animate-in fade-in"
        onClick={onClose}
      />

      {/* Palette Card */}
      <div className="relative w-full max-w-xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden z-10 animate-in zoom-in-95 duration-150 text-card-foreground">
        {/* Search input header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border bg-muted/20">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <input
            type="text"
            placeholder="Type a command or search routes, services, traces..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none font-sans"
            autoFocus
          />
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground bg-muted border border-border rounded">
            ESC
          </kbd>
        </div>

        {/* Results Body */}
        <div className="max-h-96 overflow-y-auto p-2 space-y-4 text-xs">
          {/* Navigation Section */}
          {filteredNavItems.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[10px] uppercase font-semibold tracking-wider text-muted-foreground">
                Navigation
              </p>
              <div className="space-y-0.5 mt-1">
                {filteredNavItems.map((item, idx) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={`nav-${idx}`}
                      onClick={() => handleSelect(item.path)}
                      className="flex items-center justify-between w-full px-3 py-2 rounded-lg text-foreground hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 text-muted-foreground" />
                        <span className="font-medium">{item.label}</span>
                      </div>
                      <span className="text-[10px] font-mono text-muted-foreground">Jump</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Routes Section */}
          {routeResults.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[10px] uppercase font-semibold tracking-wider text-muted-foreground">
                API Routes
              </p>
              <div className="space-y-0.5 mt-1">
                {routeResults.map((item, idx) => (
                  <button
                    key={`route-${idx}`}
                    onClick={() => handleSelect(item.path)}
                    className="flex items-center justify-between w-full px-3 py-2 rounded-lg text-foreground hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer text-left"
                  >
                    <div>
                      <span className="font-mono font-semibold">{item.label}</span>
                      <p className="text-[11px] text-muted-foreground">{item.sub}</p>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Services Section */}
          {serviceResults.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[10px] uppercase font-semibold tracking-wider text-muted-foreground">
                Backend Microservices
              </p>
              <div className="space-y-0.5 mt-1">
                {serviceResults.map((item, idx) => (
                  <button
                    key={`srv-${idx}`}
                    onClick={() => handleSelect(item.path)}
                    className="flex items-center justify-between w-full px-3 py-2 rounded-lg text-foreground hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer text-left"
                  >
                    <div>
                      <span className="font-semibold">{item.label}</span>
                      <p className="text-[11px] text-muted-foreground font-mono">{item.sub}</p>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Consumers Section */}
          {consumerResults.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[10px] uppercase font-semibold tracking-wider text-muted-foreground">
                API Consumers
              </p>
              <div className="space-y-0.5 mt-1">
                {consumerResults.map((item, idx) => (
                  <button
                    key={`csm-${idx}`}
                    onClick={() => handleSelect(item.path)}
                    className="flex items-center justify-between w-full px-3 py-2 rounded-lg text-foreground hover:bg-primary/10 hover:text-primary transition-colors cursor-pointer text-left"
                  >
                    <div>
                      <span className="font-semibold">{item.label}</span>
                      <p className="text-[11px] text-muted-foreground">{item.sub}</p>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredNavItems.length === 0 &&
            routeResults.length === 0 &&
            serviceResults.length === 0 &&
            consumerResults.length === 0 && (
              <div className="py-8 text-center text-muted-foreground">
                No commands or entities found matching "{query}"
              </div>
            )}
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-border bg-muted/40 text-[11px] text-muted-foreground">
          <span>Navigate with mouse or keyboard</span>
          <span>APIGuard Command Core</span>
        </div>
      </div>
    </div>
  )
}
