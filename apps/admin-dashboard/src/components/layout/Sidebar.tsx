import React from 'react';
import { NavLink } from 'react-router-dom';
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
  User,
  Laptop,
  History,
  Sliders,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { cn } from '../../utils/cn';
import { Tooltip } from '../ui/Tooltip';
import { useAuth } from '../../hooks/useAuth';

export interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onMobileClose?: () => void;
}

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  badgeColor?: string;
  roles?: string[];
}

interface NavSection {
  title?: string;
  items: NavItem[];
}

export function Sidebar({ isCollapsed, onToggleCollapse, onMobileClose }: SidebarProps) {
  const { hasRole } = useAuth();

  const allSections: NavSection[] = [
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
        { label: 'Routes', path: '/routes', icon: RouteIcon, badge: '34', roles: ['admin', 'operator'] },
        { label: 'Services', path: '/services', icon: Server, badge: '6', roles: ['admin', 'operator'] },
      ],
    },
    {
      title: 'TRAFFIC',
      items: [
        { label: 'Analytics', path: '/analytics', icon: BarChart3, roles: ['admin', 'operator', 'auditor'] },
        { label: 'Request Logs', path: '/logs', icon: FileText, roles: ['admin', 'operator', 'auditor'] },
      ],
    },
    {
      title: 'SECURITY',
      items: [
        { label: 'Consumers', path: '/consumers', icon: Users, roles: ['admin', 'operator'] },
        { label: 'Rate Limits', path: '/rate-limits', icon: ShieldAlert, roles: ['admin', 'operator'] },
        { label: 'Security Events', path: '/security', icon: Lock, badge: '2', badgeColor: 'bg-rose-500/20 text-rose-500', roles: ['admin', 'operator', 'auditor'] },
      ],
    },
    {
      title: 'OBSERVABILITY',
      items: [
        { label: 'System Health', path: '/observability', icon: Activity, roles: ['admin', 'operator', 'auditor'] },
        { label: 'Alerts', path: '/alerts', icon: Bell, badge: '1', badgeColor: 'bg-amber-500/20 text-amber-500', roles: ['admin', 'operator', 'auditor'] },
      ],
    },
    {
      title: 'ADMINISTRATION',
      items: [
        { label: 'User Management', path: '/users', icon: Users, roles: ['admin', 'operator'] },
        { label: 'Settings', path: '/settings', icon: Settings, roles: ['admin'] },
      ],
    },
  ];

  // Filter sections and items based on authenticated user's permissions
  const sections = allSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => (item.roles ? hasRole(item.roles) : true)),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <aside
      className={cn(
        'relative flex flex-col h-screen border-r border-border bg-card text-card-foreground transition-all duration-300 z-30 select-none shrink-0',
        isCollapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Brand Header */}
      <div
        className={cn(
          'flex items-center h-14 border-b border-border transition-all duration-300',
          isCollapsed ? 'justify-center px-2' : 'justify-between px-4'
        )}
      >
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

        {/* Floating / inline collapse toggle button */}
        <button
          onClick={onToggleCollapse}
          className={cn(
            'hidden md:flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground bg-card hover:bg-muted border border-border transition-all cursor-pointer shadow-xs',
            isCollapsed
              ? 'absolute -right-3 top-4 w-6 h-6 z-40'
              : 'w-6 h-6'
          )}
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-2 space-y-3">
        {sections.map((section, sIdx) => (
          <div key={sIdx} className="space-y-1">
            {/* Section Header or Divider */}
            {isCollapsed ? (
              sIdx > 0 && <div className="my-2 mx-auto w-5 h-px bg-border/60" />
            ) : (
              section.title && (
                <p className="px-3 py-1 text-[10px] font-semibold font-mono tracking-wider text-muted-foreground/70 uppercase">
                  {section.title}
                </p>
              )
            )}

            {/* Nav Items Column */}
            <div className="flex flex-col space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;

                const navLink = (
                  <NavLink
                    to={item.path}
                    onClick={onMobileClose}
                    title={isCollapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center rounded-lg text-xs font-medium transition-all duration-150 group cursor-pointer relative',
                        isCollapsed
                          ? 'w-10 h-10 justify-center mx-auto'
                          : 'w-full gap-3 px-3 py-2',
                        isActive
                          ? 'bg-primary/15 text-primary font-semibold'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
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
                          <span className="absolute -left-2 top-2 bottom-2 w-1 rounded-r-full bg-primary" />
                        )}
                      </>
                    )}
                  </NavLink>
                );

                if (isCollapsed) {
                  return (
                    <Tooltip
                      key={item.path}
                      content={item.label}
                      position="right"
                      containerClassName="w-full flex justify-center py-0.5"
                    >
                      {navLink}
                    </Tooltip>
                  );
                }

                return <div key={item.path}>{navLink}</div>;
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Gateway Engine Status in Footer */}
      {isCollapsed ? (
        <div className="p-2 border-t border-border flex justify-center">
          <Tooltip content="Cluster: 3 Nodes Online" position="right" containerClassName="flex justify-center">
            <div className="w-8 h-8 rounded-lg bg-muted/40 flex items-center justify-center cursor-pointer">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
          </Tooltip>
        </div>
      ) : (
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
  );
}
