import React, { useState, useEffect } from 'react';
import { accountApi } from '../../../api/account.api';
import { UserActivityEventDto, UserLoginAttemptDto } from '@apiguard/shared-types';

export function useActivityTab() {
  const [activeSubTab, setActiveSubTab] = useState<'timeline' | 'logins'>('timeline');
  const [activities, setActivities] = useState<UserActivityEventDto[]>([]);
  const [loginAttempts, setLoginAttempts] = useState<UserLoginAttemptDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Pagination states
  const [timelinePage, setTimelinePage] = useState(1);
  const [timelinePageSize, setTimelinePageSize] = useState(10);

  const [loginsPage, setLoginsPage] = useState(1);
  const [loginsPageSize, setLoginsPageSize] = useState(10);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [actData, loginData] = await Promise.all([
        accountApi.getActivity(200),
        accountApi.getLoginAttempts(200),
      ]);
      setActivities(actData);
      setLoginAttempts(loginData);
    } catch {
      // Fallback preview data
      setActivities([
        {
          id: '1',
          userId: 'usr_admin',
          eventType: 'LOGIN_SUCCESS',
          description: 'Authenticated from Chrome on Windows',
          ipAddress: '127.0.0.1',
          createdAt: new Date().toISOString(),
        },
        {
          id: '2',
          userId: 'usr_admin',
          eventType: 'PROFILE_UPDATED',
          description: 'Updated personal profile information',
          ipAddress: '127.0.0.1',
          createdAt: new Date(Date.now() - 3600000).toISOString(),
        },
      ]);
      setLoginAttempts([
        {
          id: '1',
          userId: 'usr_admin',
          email: 'admin@apiguard.dev',
          ipAddress: '127.0.0.1',
          success: true,
          attemptedAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Timeline slice calculations
  const totalTimeline = activities.length;
  const startTimelineIdx = (timelinePage - 1) * timelinePageSize;
  const paginatedActivities = activities.slice(startTimelineIdx, startTimelineIdx + timelinePageSize);

  // Logins slice calculations
  const totalLogins = loginAttempts.length;
  const startLoginsIdx = (loginsPage - 1) * loginsPageSize;
  const paginatedLogins = loginAttempts.slice(startLoginsIdx, startLoginsIdx + loginsPageSize);

  return {
    activeSubTab,
    setActiveSubTab,
    activities,
    loginAttempts,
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
  };
}
