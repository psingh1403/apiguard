import React from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Route as RouteIcon,
  Server,
  BookOpen,
  BarChart3,
  FileText,
  ShieldAlert,
  Users,
  Lock,
  Activity,
  Bell,
  Settings,
  Shield,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { cn } from '../../utils/cn'
import { Tooltip } from '../ui/Tooltip'

export interface SidebarProps {
  isCollapsed: boolean
  onToggleCollapse: () => void
  onMobileClose?: () => void
}

interface NavSection {
  title?: string
  items: {
    label: string
    path: string
    icon: React.ComponentType<{ className?: string }>
    badge?: string | number
    badgeColor?: string
  }[]
}

export function Sidebar({ isCollapsed, onToggleCollapse, onMobileClose }: SidebarProps) {
  const sections: NavSection[] = [
    {
      title: 'OVERVIEW',
      items: [
        { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      ],
    },
    {
      title: 'GATEWAY',
      items: [
        { label: 'API Catalog', path: '/apis', icon: BookOpen, badge: '9' },
        { label: 'Routes', path: '/routes', icon: RouteIcon, badge: '34' },
        { label: 'Services', path: '/services', icon: Server, badge: '6' },
      ],
    },
    {
      title: 'TRAFFIC',
      items: [
        { label: 'Analytics', path: '/analytics', icon: BarChart3 },
        { label: 'Request Logs', path: '/logs', icon: FileText },
      ],
    },
    {
      title: 'SECURITY',
      items: [
        { label: 'Consumers', path: '/consumers', icon: Users },
        { label: 'Rate Limits', path: '/rate-limits', icon: ShieldAlert },
        { label: 'Security Events', path: '/security', icon: Lock, badge: '2', badgeColor: 'bg-rose-500/20 text-rose-500' },
      ],
    },
    {
      title: 'OBSERVABILITY',
      items: [
        { label: 'System Health', path: '/observability', icon: Activity },
        { label: 'Alerts', path: '/alerts', icon: Bell, badge: '1', badgeColor: 'bg-amber-500/20 text-amber-500' },
      ],
    },
    {
      title: 'ADMINISTRATION',
      items: [
        { label: 'Settings', path: '/settings', icon: Settings },
      ],
    },
  ]

  return (
    <aside
      className={cn(
        'relative flex flex-col h-screen border-r border-border bg-card text-card-foreground transition-all duration-300 z-30 select-none',
        isCollapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between h-14 px-4 border-b border-border">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-primary-foreground shadow-sm shrink-0 font-bold">
            <Shield className="w-4 h-4" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col min-w-0">
              <span className="font-mono font-bold text-sm tracking-tight text-foreground flex items-center gap-1.5">
                APIGuard
                <span className="text-[9px] font-mono font-normal px-1 py-0.2 rounded bg-primary/10 text-primary border border-primary/20">
                  GW
                </span>
              </span>
              <span className="text-[10px] font-medium text-muted-foreground truncate">
                Gateway & Observability
              </span>
            </div>
          )}
        </div>

        {/* Collapse toggle button on desktop */}
        <button
          onClick={onToggleCollapse}
          className="hidden md:flex items-center justify-center w-6 h-6 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-2.5 space-y-4">
        {sections.map((section, sIdx) => (
          <div key={sIdx} className="space-y-1">
            {!isCollapsed && section.title && (
              <p className="px-3 py-1 text-[10px] font-semibold font-mono tracking-wider text-muted-foreground/70 uppercase">
                {section.title}
              </p>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon
                const linkContent = (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={onMobileClose}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 group cursor-pointer relative',
                        isActive
                          ? 'bg-primary/15 text-primary font-semibold'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted/60',
                        isCollapsed && 'justify-center px-0'
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={cn(
                            'w-4 h-4 shrink-0 transition-colors',
                            isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                          )}
                        />
                        {!isCollapsed && (
                          <div className="flex items-center justify-between flex-1 min-w-0">
                            <span className="truncate">{item.label}</span>
                            {item.badge && (
                              <span
                                className={cn(
                                  'text-[10px] font-mono px-1.5 py-0.2 rounded-full font-medium',
                                  item.badgeColor || 'bg-muted text-muted-foreground'
                                )}
                              >
                                {item.badge}
                              </span>
                            )}
                          </div>
                        )}
                        {isActive && isCollapsed && (
                          <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r bg-primary" />
                        )}
                      </>
                    )}
                  </NavLink>
                )

                if (isCollapsed) {
                  return (
                    <Tooltip key={item.path} content={item.label} position="right">
                      {linkContent}
                    </Tooltip>
                  )
                }

                return linkContent
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Gateway Engine Status in Footer */}
      {!isCollapsed && (
        <div className="p-3 border-t border-border bg-muted/20 m-2 rounded-lg">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono text-[11px] text-muted-foreground">Cluster Status</span>
            <span className="flex items-center gap-1.5 font-mono text-[11px] text-emerald-500 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> ONLINE
            </span>
          </div>
          <p className="text-[10px] text-muted-foreground font-mono mt-1">v1.0.0 • 3 Nodes Running</p>
        </div>
      )}
    </aside>
  )
}
