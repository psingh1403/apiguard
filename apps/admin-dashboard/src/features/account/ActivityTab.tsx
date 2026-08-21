import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Pagination } from '../../components/ui/Pagination';
import {
  History,
  ShieldCheck,
  ShieldAlert,
  Key,
  UserCheck,
  RefreshCw,
  Clock,
  Globe,
  Lock,
} from 'lucide-react';
import { useActivityTab } from './hooks/useActivityTab';

export function ActivityTab() {
  const {
    activeSubTab,
    setActiveSubTab,
    isLoading,
    timelinePage,
    setTimelinePage,
    timelinePageSize,
    setTimelinePageSize,
    loginsPage,
    setLoginsPage,
    loginsPageSize,
    setLoginsPageSize,
    totalTimeline,
    paginatedActivities,
    totalLogins,
    paginatedLogins,
    fetchData,
  } = useActivityTab();

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'LOGIN_SUCCESS':
        return <ShieldCheck className="w-4 h-4 text-emerald-500" />;
      case 'LOGIN_FAILED':
        return <ShieldAlert className="w-4 h-4 text-rose-500" />;
      case 'PASSWORD_CHANGED':
        return <Key className="w-4 h-4 text-amber-500" />;
      case 'PROFILE_UPDATED':
      case 'AVATAR_UPDATED':
      case 'AVATAR_REMOVED':
        return <UserCheck className="w-4 h-4 text-primary" />;
      case 'SESSION_REVOKED':
      case 'ALL_SESSIONS_REVOKED':
        return <Lock className="w-4 h-4 text-indigo-500" />;
      default:
        return <History className="w-4 h-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Toggle & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex rounded-lg border border-border p-1 bg-muted/40">
          <button
            onClick={() => setActiveSubTab('timeline')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              activeSubTab === 'timeline'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Security Activity Timeline ({totalTimeline})
          </button>
          <button
            onClick={() => setActiveSubTab('logins')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
              activeSubTab === 'logins'
                ? 'bg-card text-foreground shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Recent Login Attempts ({totalLogins})
          </button>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={fetchData}
          isLoading={isLoading}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          {isLoading ? 'Refreshing...' : 'Refresh Audit Trail'}
        </Button>
      </div>

      {activeSubTab === 'timeline' ? (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <History className="w-4 h-4 text-primary" /> Account Audit Timeline
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Immutable chronological record of security operations on this account.
            </p>
          </CardHeader>
          <CardContent>
            {totalTimeline === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground font-mono">
                No activity logs recorded yet.
              </div>
            ) : (
              <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
                {paginatedActivities.map((act) => (
                  <div key={act.id} className="relative group">
                    {/* Event Dot */}
                    <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-card border border-border flex items-center justify-center shadow-xs">
                      {getEventIcon(act.eventType)}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-foreground">{act.description}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-muted text-muted-foreground border border-border">
                          {act.eventType}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] font-mono text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(act.createdAt).toLocaleString()}
                        </span>
                        {act.ipAddress && (
                          <span className="flex items-center gap-1">
                            <Globe className="w-3 h-3" />
                            {act.ipAddress}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>

          {/* Reusable Pagination Component */}
          <Pagination
            currentPage={timelinePage}
            totalItems={totalTimeline}
            pageSize={timelinePageSize}
            onPageChange={setTimelinePage}
            onPageSizeChange={setTimelinePageSize}
            itemLabel="events"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" /> Login Attempts History
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              Recent authentication events recorded in user_db login_attempts table.
            </p>
          </CardHeader>
          <CardContent className="p-0">
            {totalLogins === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground font-mono">
                No login attempts recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted/50 border-b border-border text-muted-foreground font-mono uppercase text-[10px]">
                    <tr>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Email Identity</th>
                      <th className="px-4 py-2.5">IP Address</th>
                      <th className="px-4 py-2.5">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {paginatedLogins.map((item) => (
                      <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3">
                          {item.success ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                              <ShieldCheck className="w-3 h-3" /> SUCCESS
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/10 text-rose-500 border border-rose-500/20">
                              <ShieldAlert className="w-3 h-3" /> FAILED
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">{item.email}</td>
                        <td className="px-4 py-3 font-mono text-muted-foreground">{item.ipAddress}</td>
                        <td className="px-4 py-3 font-mono text-muted-foreground">
                          {new Date(item.attemptedAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>

          {/* Reusable Pagination Component */}
          <Pagination
            currentPage={loginsPage}
            totalItems={totalLogins}
            pageSize={loginsPageSize}
            onPageChange={setLoginsPage}
            onPageSizeChange={setLoginsPageSize}
            itemLabel="records"
          />
        </Card>
      )}
    </div>
  );
}
