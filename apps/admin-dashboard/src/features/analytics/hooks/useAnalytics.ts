import { useState, useEffect } from 'react';
import { AnalyticsSummary } from '../../../types/analytics.types';
import { analyticsApi } from '../../../api/analytics.api';

export function useAnalytics() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('24h');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');

  const loadAnalytics = async () => {
    setIsLoading(true);
    try {
      const res = await analyticsApi.getAnalytics({
        timeRange,
        serviceId: serviceFilter,
        method: methodFilter,
      });
      setData(res);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, [timeRange, serviceFilter, methodFilter]);

  return {
    data,
    isLoading,
    timeRange,
    setTimeRange,
    serviceFilter,
    setServiceFilter,
    methodFilter,
    setMethodFilter,
    loadAnalytics,
  };
}
