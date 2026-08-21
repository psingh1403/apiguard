import React from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { PageHeader } from '../../components/layout/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { User, Shield, Laptop, History, Bell, Sliders, CheckCircle2, AlertCircle } from 'lucide-react';

export function AccountLayout() {
  const { user } = useAuth();
  const location = useLocation();

  const tabs = [
    { label: 'Profile', path: '/account/profile', icon: User },
    { label: 'Security & Password', path: '/account/security', icon: Shield },
    { label: 'Active Sessions', path: '/account/sessions', icon: Laptop },
    { label: 'Activity & Logins', path: '/account/activity', icon: History },
    { label: 'Notifications', path: '/account/notifications', icon: Bell },
    { label: 'Preferences', path: '/account/preferences', icon: Sliders },
  ];

  const roleColors: Record<string, string> = {
    admin: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
    operator: 'bg-primary/10 text-primary border-primary/20',
    auditor: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    user: 'bg-muted text-muted-foreground border-border',
  };

  const primaryRole = user?.role || 'user';
  const roleBadgeStyle = roleColors[primaryRole] || roleColors.user;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <PageHeader
        title="Account & Security Center"
        description="Manage your enterprise identity, credentials, active device sessions, security audit activity, and platform preferences."
        badge={
          <div className="flex items-center gap-2">
            <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full border ${roleBadgeStyle}`}>
              {primaryRole}
            </span>
            {user?.emailVerified ? (
              <span className="text-[10px] font-mono text-emerald-500 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Verified
              </span>
            ) : (
              <span className="text-[10px] font-mono text-amber-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> Unverified
              </span>
            )}
          </div>
        }
      />

      {/* User Summary Card */}
      <div className="p-4 sm:p-5 rounded-2xl border border-border bg-card/60 backdrop-blur-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-primary to-indigo-600 text-primary-foreground flex items-center justify-center font-bold text-xl shadow-lg shadow-primary/20 overflow-hidden shrink-0 border border-border">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
            ) : user?.firstName && user?.lastName ? (
              `${user.firstName[0]}${user.lastName[0]}`
            ) : user?.name ? (
              user.name.slice(0, 2).toUpperCase()
            ) : (
              'AG'
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-foreground">{user?.name || 'Operator'}</h2>
              <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full border ${roleBadgeStyle}`}>
                {primaryRole}
              </span>
            </div>
            <p className="text-xs text-muted-foreground font-mono mt-0.5">{user?.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end text-xs font-mono text-muted-foreground">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>Status: {user?.status || 'active'}</span>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="border-b border-border overflow-x-auto">
        <div className="flex gap-2 min-w-max">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive =
              location.pathname === tab.path ||
              (tab.path === '/account/profile' && location.pathname === '/account');

            return (
              <NavLink
                key={tab.path}
                to={tab.path}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-primary text-primary font-bold'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </NavLink>
            );
          })}
        </div>
      </div>

      {/* Sub-Tab Content */}
      <div className="animate-in fade-in-50 duration-200">
        <Outlet />
      </div>
    </div>
  );
}
