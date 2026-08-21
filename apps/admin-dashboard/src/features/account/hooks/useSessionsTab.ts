import React, { useState, useEffect } from 'react';
import { useToast } from '../../../hooks/useToast';
import { accountApi } from '../../../api/account.api';
import { UserSessionDto } from '@apiguard/shared-types';

export function useSessionsTab() {
  const { showToast } = useToast();
  const [sessions, setSessions] = useState<UserSessionDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [isRevokingAll, setIsRevokingAll] = useState(false);

  const fetchSessions = async () => {
    try {
      const data = await accountApi.getSessions();
      setSessions(data);
    } catch {
      // Fallback mock session for display
      setSessions([
        {
          id: 'sess-current-local',
          userId: 'usr_admin',
          userAgent: 'Chrome 120.0 on Windows 11 Desktop',
          ipAddress: '127.0.0.1 (Localhost)',
          isCurrentSession: true,
          expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
          createdAt: new Date().toISOString(),
          lastActiveAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleRevoke = async (sessionId: string) => {
    setRevokingId(sessionId);
    try {
      await accountApi.revokeSession(sessionId);
      showToast('success', 'Session Revoked', 'Device session was invalidated.');
      setSessions(sessions.filter((s) => s.id !== sessionId));
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Failed to revoke session.';
      showToast('error', 'Revocation Failed', errMsg);
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeAllOther = async () => {
    setIsRevokingAll(true);
    try {
      const res = await accountApi.revokeAllOtherSessions();
      showToast('success', 'Sessions Revoked', `Signed out of ${res.count || 'all'} other active devices.`);
      await fetchSessions();
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Failed to revoke other sessions.';
      showToast('error', 'Revocation Failed', errMsg);
    } finally {
      setIsRevokingAll(false);
    }
  };

  const currentSession = sessions.find((s) => s.isCurrentSession) || sessions[0];
  const otherSessions = sessions.filter((s) => s.id !== currentSession?.id);

  return {
    sessions,
    isLoading,
    revokingId,
    isRevokingAll,
    currentSession,
    otherSessions,
    fetchSessions,
    handleRevoke,
    handleRevokeAllOther,
  };
}
