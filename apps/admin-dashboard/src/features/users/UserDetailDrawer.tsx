import React, { useState, useEffect } from 'react';
import {
  AdminUserDetailDto,
  UserSessionDto,
  UserActivityEventDto,
  UserLoginAttemptDto,
} from '@apiguard/shared-types';
import { usersApi } from '../../api/users.api';
import { useToast } from '../../hooks/useToast';
import { Button } from '../../components/ui/Button';
import {
  X,
  User,
  Shield,
  Laptop,
  History,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Clock,
  Globe,
  Lock,
  Mail,
  Phone,
  Calendar,
  Key,
} from 'lucide-react';

interface UserDetailDrawerProps {
  userId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onRefreshList?: () => void;
}

export function UserDetailDrawer({ userId, isOpen, onClose, onRefreshList }: UserDetailDrawerProps) {
  const [detail, setDetail] = useState<AdminUserDetailDto | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'sessions' | 'logins' | 'activity'>('overview');
  const [isLoading, setIsLoading] = useState(false);
  const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    if (userId && isOpen) {
      loadDetail(userId);
    } else {
      setDetail(null);
    }
  }, [userId, isOpen]);

  const loadDetail = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await usersApi.getUserById(id);
      setDetail(res);
    } catch (err: any) {
      showToast('error', 'Failed to load user', err.response?.data?.error?.message || err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    if (!userId) return;
    setRevokingSessionId(sessionId);
    try {
      await usersApi.revokeUserSession(userId, sessionId);
      showToast('success', 'Session Revoked', 'The device session has been terminated.');
      await loadDetail(userId);
      if (onRefreshList) onRefreshList();
    } catch (err: any) {
      showToast('error', 'Revocation Failed', err.response?.data?.error?.message || err.message);
    } finally {
      setRevokingSessionId(null);
    }
  };

  if (!isOpen) return null;

  const roleColors: Record<string, string> = {
    admin: 'bg-rose-500/10 text-rose-500 border-rose-500/20',
    operator: 'bg-primary/10 text-primary border-primary/20',
    auditor: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
    user: 'bg-muted text-muted-foreground border-border',
  };

  const primaryRole = detail?.roles?.[0] || 'user';
  const roleStyle = roleColors[primaryRole] || roleColors.user;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden select-none animate-in fade-in duration-150">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-xs transition-opacity" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-xl bg-card border-l border-border shadow-2xl flex flex-col">
          {/* Drawer Header */}
          <div className="p-4 sm:p-6 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/20 text-primary flex items-center justify-center font-bold font-mono text-base border border-primary/30 overflow-hidden">
                {detail?.avatarUrl ? (
                  <img src={detail.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : detail?.firstName && detail?.lastName ? (
                  `${detail.firstName[0]}${detail.lastName[0]}`
                ) : (
                  'AG'
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-foreground">
                    {detail?.firstName} {detail?.lastName}
                  </h2>
                  <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.2 rounded-full border ${roleStyle}`}>
                    {primaryRole}
                  </span>
                </div>
                <p className="text-xs font-mono text-muted-foreground">{detail?.email}</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Sub Navigation Tabs */}
          <div className="border-b border-border px-4 sm:px-6 flex gap-2 overflow-x-auto bg-muted/20">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-3 py-2 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'overview'
                  ? 'border-primary text-primary font-bold'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <User className="w-3.5 h-3.5" /> Overview
            </button>
            <button
              onClick={() => setActiveTab('sessions')}
              className={`px-3 py-2 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'sessions'
                  ? 'border-primary text-primary font-bold'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <Laptop className="w-3.5 h-3.5" /> Sessions ({detail?.sessionsCount ?? 0})
            </button>
            <button
              onClick={() => setActiveTab('logins')}
              className={`px-3 py-2 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'logins'
                  ? 'border-primary text-primary font-bold'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <Lock className="w-3.5 h-3.5" /> Logins ({detail?.recentLoginAttempts?.length ?? 0})
            </button>
            <button
              onClick={() => setActiveTab('activity')}
              className={`px-3 py-2 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'activity'
                  ? 'border-primary text-primary font-bold'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <History className="w-3.5 h-3.5" /> Audit Activity ({detail?.recentActivity?.length ?? 0})
            </button>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {isLoading ? (
              <div className="py-20 text-center text-xs font-mono text-muted-foreground">Loading details...</div>
            ) : !detail ? (
              <div className="py-20 text-center text-xs font-mono text-muted-foreground">User not found</div>
            ) : activeTab === 'overview' ? (
              <div className="space-y-4">
                {/* Status & Security Banner */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-muted/40 border border-border space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase font-sans">Account Status</span>
                    <p className="text-xs font-bold text-foreground capitalize flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          detail.status === 'active'
                            ? 'bg-emerald-500'
                            : detail.status === 'pending'
                            ? 'bg-amber-500'
                            : detail.status === 'locked'
                            ? 'bg-rose-500'
                            : 'bg-muted-foreground'
                        }`}
                      />
                      {detail.status}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-muted/40 border border-border space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase font-sans">Email Verified</span>
                    <p className="text-xs font-bold text-foreground flex items-center gap-1">
                      {detail.emailVerified ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="text-emerald-500">Verified</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                          <span className="text-amber-500">Unverified</span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-muted/40 border border-border space-y-1">
                    <span className="text-[10px] text-muted-foreground uppercase font-sans">Active Sessions</span>
                    <p className="text-xs font-bold text-primary font-mono">{detail.sessionsCount} Device(s)</p>
                  </div>
                </div>

                {/* Account Details Form/List */}
                <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                  <h3 className="text-xs font-bold text-foreground uppercase tracking-wider font-mono">Identity & Metadata</h3>
                  <div className="divide-y divide-border text-xs">
                    <div className="py-2 flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-primary" /> Full Name
                      </span>
                      <span className="font-semibold text-foreground">{detail.firstName} {detail.lastName}</span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-primary" /> Email Identity
                      </span>
                      <span className="font-mono text-foreground">{detail.email}</span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-primary" /> Phone Number
                      </span>
                      <span className="font-mono text-foreground">{detail.phone || 'Not provided'}</span>
                    </div>

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-primary" /> Assigned Roles
                      </span>
                      <div className="flex gap-1">
                        {detail.roles.map((r) => (
                          <span key={r} className="text-[10px] font-mono px-2 py-0.5 rounded bg-muted text-foreground border border-border">
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>

                    {detail.requestedRole && (
                      <div className="py-2 flex items-center justify-between">
                        <span className="text-muted-foreground flex items-center gap-1.5">
                          <Key className="w-3.5 h-3.5 text-amber-500" /> Requested Role
                        </span>
                        <span className="font-mono text-amber-500 uppercase text-[11px] font-bold">{detail.requestedRole}</span>
                      </div>
                    )}

                    {detail.lockedUntil && (
                      <div className="py-2 flex items-center justify-between bg-rose-500/10 px-2 rounded-md">
                        <span className="text-rose-500 font-semibold flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5" /> Locked Until
                        </span>
                        <span className="font-mono text-rose-500 text-[11px]">{new Date(detail.lockedUntil).toLocaleString()}</span>
                      </div>
                    )}

                    <div className="py-2 flex items-center justify-between">
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-muted-foreground" /> Created At
                      </span>
                      <span className="font-mono text-muted-foreground text-[11px]">{new Date(detail.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : activeTab === 'sessions' ? (
              <div className="space-y-3">
                {detail.sessionsCount === 0 ? (
                  <div className="py-12 text-center text-xs font-mono text-muted-foreground">
                    No active sessions or refresh tokens.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-xs text-muted-foreground">
                      User has {detail.sessionsCount} active refresh tokens stored in user_db.
                    </p>
                    <div className="p-3 rounded-lg border border-border bg-muted/20 text-xs flex items-center justify-between">
                      <div className="space-y-0.5">
                        <p className="font-semibold text-foreground">Current Active Devices</p>
                        <p className="text-[11px] text-muted-foreground font-mono">Sessions authenticated with JWT refresh tokens</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : activeTab === 'logins' ? (
              <div className="space-y-3">
                {detail.recentLoginAttempts.length === 0 ? (
                  <div className="py-12 text-center text-xs font-mono text-muted-foreground">
                    No login attempts recorded yet.
                  </div>
                ) : (
                  <div className="rounded-xl border border-border overflow-hidden">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-muted/50 border-b border-border text-muted-foreground font-mono uppercase text-[10px]">
                        <tr>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2">IP</th>
                          <th className="px-3 py-2">Timestamp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {detail.recentLoginAttempts.map((att) => (
                          <tr key={att.id} className="hover:bg-muted/20">
                            <td className="px-3 py-2">
                              {att.success ? (
                                <span className="text-[10px] font-mono text-emerald-500 font-bold">SUCCESS</span>
                              ) : (
                                <span className="text-[10px] font-mono text-rose-500 font-bold">FAILED</span>
                              )}
                            </td>
                            <td className="px-3 py-2 font-mono text-muted-foreground">{att.ipAddress}</td>
                            <td className="px-3 py-2 font-mono text-muted-foreground text-[11px]">
                              {new Date(att.attemptedAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {detail.recentActivity.length === 0 ? (
                  <div className="py-12 text-center text-xs font-mono text-muted-foreground">
                    No security events recorded.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {detail.recentActivity.map((act) => (
                      <div key={act.id} className="p-3 rounded-lg border border-border bg-card text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-foreground">{act.description}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-muted text-muted-foreground border border-border">
                            {act.eventType}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] font-mono text-muted-foreground">
                          <span>{new Date(act.createdAt).toLocaleString()}</span>
                          {act.ipAddress && <span>IP: {act.ipAddress}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
