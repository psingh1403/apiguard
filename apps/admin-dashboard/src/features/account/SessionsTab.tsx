import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Laptop, Smartphone, Globe, Shield, LogOut, CheckCircle2, Clock } from 'lucide-react';
import { useSessionsTab } from './hooks/useSessionsTab';

export function SessionsTab() {
  const {
    isLoading,
    revokingId,
    isRevokingAll,
    currentSession,
    otherSessions,
    handleRevoke,
    handleRevokeAllOther,
  } = useSessionsTab();

  if (isLoading) {
    return <div className="p-12 text-center text-xs text-muted-foreground font-mono">Loading active sessions...</div>;
  }

  const getDeviceIcon = (ua?: string | null) => {
    const text = (ua || '').toLowerCase();
    if (text.includes('mobile') || text.includes('iphone') || text.includes('android')) {
      return <Smartphone className="w-5 h-5 text-indigo-500" />;
    }
    return <Laptop className="w-5 h-5 text-primary" />;
  };

  return (
    <div className="space-y-6">
      {/* Top Banner with Revoke All Action */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl border border-border bg-card gap-4">
        <div>
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" /> Active Device Sessions
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage browser sessions and devices authenticated with your account refresh tokens.
          </p>
        </div>
        {otherSessions.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleRevokeAllOther}
            isLoading={isRevokingAll}
            className="text-rose-500 border-rose-500/30 hover:bg-rose-500/10 text-xs shrink-0"
            leftIcon={<LogOut className="w-3.5 h-3.5" />}
          >
            {isRevokingAll ? 'Signing Out...' : 'Sign Out All Other Sessions'}
          </Button>
        )}
      </div>

      {/* Current Active Session Card */}
      {currentSession && (
        <Card className="border-primary/40 bg-primary/5">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-bold flex items-center gap-2 text-primary">
                {getDeviceIcon(currentSession.userAgent)} Current Active Session
              </CardTitle>
              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Active Now
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <p className="font-semibold text-foreground">{currentSession.userAgent}</p>
            <div className="flex flex-wrap items-center gap-4 text-muted-foreground font-mono text-[11px]">
              <span className="flex items-center gap-1">
                <Globe className="w-3 h-3 text-primary" /> {currentSession.ipAddress}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-primary" /> Created: {new Date(currentSession.createdAt).toLocaleString()}
              </span>
              <span className="text-emerald-500">Expires: {new Date(currentSession.expiresAt).toLocaleDateString()}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Other Sessions List */}
      <div className="space-y-4">
        <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-muted-foreground">
          Other Authenticated Devices ({otherSessions.length})
        </h4>

        {otherSessions.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-dashed border-border text-xs text-muted-foreground font-mono">
            No other active browser sessions or devices detected.
          </div>
        ) : (
          <div className="space-y-3">
            {otherSessions.map((session) => (
              <Card key={session.id} className="hover:border-border/80 transition-colors">
                <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-muted border border-border shrink-0">
                      {getDeviceIcon(session.userAgent)}
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-foreground">{session.userAgent}</p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Globe className="w-3 h-3" /> {session.ipAddress}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" /> Last Active: {new Date(session.lastActiveAt || session.createdAt || Date.now()).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRevoke(session.id)}
                    isLoading={revokingId === session.id}
                    className="text-rose-500 border-rose-500/30 hover:bg-rose-500/10 text-xs shrink-0"
                    leftIcon={<LogOut className="w-3.5 h-3.5" />}
                  >
                    {revokingId === session.id ? 'Revoking...' : 'Revoke Session'}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
