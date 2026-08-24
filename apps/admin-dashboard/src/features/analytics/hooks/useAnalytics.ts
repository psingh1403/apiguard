import { useState, useEffect, useCallback } from 'react';
import { AnalyticsSummary } from '../../../types/analytics.types';
import { BackendService } from '../../../types/service.types';
import { analyticsApi } from '../../../api/analytics.api';
import { servicesApi } from '../../../api/services.api';

export function useAnalytics() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [services, setServices] = useState<BackendService[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [timeRange, setTimeRange] = useState('24h');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');

  // Load live services once
  useEffect(() => {
    servicesApi.getServices().then((list) => setServices(list || []));
  }, []);

  const loadAnalytics = useCallback(async (showFullLoading = true) => {
    if (showFullLoading) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const res = await analyticsApi.getAnalytics({
        timeRange,
        serviceId: serviceFilter !== 'ALL' ? serviceFilter : undefined,
        method: methodFilter !== 'ALL' ? methodFilter : undefined,
      });
      setData(res);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [timeRange, serviceFilter, methodFilter]);

  // Initial and reactive load
  useEffect(() => {
    loadAnalytics(true);
  }, [loadAnalytics]);

  // 10s auto-refresh polling in the background
  useEffect(() => {
    const interval = setInterval(() => {
      loadAnalytics(false);
    }, 10000);
    return () => clearInterval(interval);
  }, [loadAnalytics]);

  return {
    data,
    services,
    isLoading,
    isRefreshing,
    timeRange,
    setTimeRange,
    serviceFilter,
    setServiceFilter,
    methodFilter,
    setMethodFilter,
    loadAnalytics,
  };
}
