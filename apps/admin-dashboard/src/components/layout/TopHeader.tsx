import React, { useState, useRef, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Search,
  Moon,
  Sun,
  Menu,
  User,
  LogOut,
  Settings,
  Shield,
  ExternalLink,
} from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'
import { useAuth } from '../../hooks/useAuth'
import { EnvironmentBadge } from '../common/EnvironmentBadge'
import { NotificationDropdown } from '../common/NotificationDropdown'

export interface TopHeaderProps {
  onOpenMobileSidebar: () => void
  onOpenCommandPalette: () => void
}

export function TopHeader({ onOpenMobileSidebar, onOpenCommandPalette }: TopHeaderProps) {
  const { theme, toggleTheme } = useTheme()
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const userMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Page title generator from path
  const pathName = location.pathname.replace('/', '')
  const titleMap: Record<string, string> = {
    dashboard: 'Overview Dashboard',
    routes: 'API Gateway Routes',
    services: 'Backend Microservices',
    analytics: 'API Traffic Analytics',
    logs: 'Request Logs Explorer',
    'rate-limits': 'Distributed Rate Limiting',
    consumers: 'API Consumers & Keys',
    security: 'Security & Threat Center',
    observability: 'Observability & System Health',
    alerts: 'Incident Alerts',
    settings: 'Gateway Settings',
  }
  const pageTitle = titleMap[pathName] || 'Dashboard'

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between h-14 px-4 sm:px-6 border-b border-border bg-card/85 backdrop-blur-md text-card-foreground select-none">
      {/* Left side: Mobile menu toggle + Breadcrumbs / Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileSidebar}
          className="md:hidden p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-muted-foreground hidden sm:inline">APIGuard /</span>
          <h1 className="text-sm font-semibold text-foreground tracking-tight">{pageTitle}</h1>
        </div>
      </div>

      {/* Right side: Environment Selector, Search, Notifications, Theme, User Menu */}
      <div className="flex items-center gap-2.5">
        {/* Environment Badge */}
        <EnvironmentBadge />

        {/* Global Search Bar button */}
        <button
          onClick={onOpenCommandPalette}
          className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-md border border-border bg-muted/40 hover:bg-muted text-xs text-muted-foreground transition-colors cursor-pointer"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Quick Search...</span>
          <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-card border border-border rounded text-muted-foreground shadow-xs">
            Ctrl+K
          </kbd>
        </button>

        <button
          onClick={onOpenCommandPalette}
          className="sm:hidden p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
          aria-label="Search"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Incident Notifications */}
        <NotificationDropdown />

        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          aria-label="Toggle theme"
          title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
        </button>

        <div className="h-4 w-px bg-border mx-0.5" />

        {/* User Profile Menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
            className="flex items-center gap-2 p-1 rounded-full hover:ring-2 hover:ring-primary/40 transition-all cursor-pointer"
          >
            <div className="flex items-center justify-center w-7 h-7 rounded-full bg-primary/20 text-primary border border-primary/30 font-semibold text-xs">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'AG'}
            </div>
          </button>

          {isUserMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-card p-1 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-100 text-card-foreground">
              <div className="px-3 py-2 border-b border-border mb-1">
                <p className="text-xs font-semibold text-foreground truncate">{user?.name || 'Administrator'}</p>
                <p className="text-[11px] text-muted-foreground truncate">{user?.email || 'admin@apiguard.dev'}</p>
                <span className="inline-block mt-1 text-[9px] font-mono px-1.5 py-0.2 rounded bg-primary/10 text-primary border border-primary/20">
                  {user?.role || 'System Admin'}
                </span>
              </div>

              <div className="space-y-0.5">
                <button
                  onClick={() => {
                    setIsUserMenuOpen(false)
                    navigate('/settings')
                  }}
                  className="flex items-center gap-2 w-full px-2.5 py-1.5 text-xs rounded-md text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Gateway Settings</span>
                </button>
                <button
                  onClick={() => {
                    setIsUserMenuOpen(false)
                    navigate('/observability')
                  }}
                  className="flex items-center gap-2 w-full px-2.5 py-1.5 text-xs rounded-md text-foreground hover:bg-muted transition-colors cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Telemetry Health</span>
                </button>
              </div>

              <div className="border-t border-border mt-1 pt-1">
                <button
                  onClick={() => {
                    setIsUserMenuOpen(false)
                    logout()
                    navigate('/login')
                  }}
                  className="flex items-center gap-2 w-full px-2.5 py-1.5 text-xs rounded-md text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
