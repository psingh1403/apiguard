import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardApi, DashboardOverviewResponse } from '../../../api/dashboard.api';

export function useDashboard() {
  const [timeRange, setTimeRange] = useState<'5m' | '1h' | '24h' | '7d'>('24h');
  const [data, setData] = useState<DashboardOverviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const navigate = useNavigate();

  const loadData = async (range: string, isManualRefresh = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      const res = await dashboardApi.getOverview(range);
      setData(res);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(timeRange);
  }, [timeRange]);

  return {
    timeRange,
    setTimeRange,
    data,
    isLoading,
    isRefreshing,
    navigate,
    loadData,
  };
}
