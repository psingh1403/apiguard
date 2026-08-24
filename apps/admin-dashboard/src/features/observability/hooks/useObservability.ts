import { useState, useEffect, useCallback } from 'react';
import { ObservabilityTelemetry } from '../../../types/observability.types';
import { observabilityApi } from '../../../api/observability.api';

export function useObservability() {
  const [telemetry, setTelemetry] = useState<ObservabilityTelemetry | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadTelemetry = useCallback(async (showFullLoading = true) => {
    if (showFullLoading) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const data = await observabilityApi.getTelemetry();
      setTelemetry(data);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadTelemetry(true);
  }, [loadTelemetry]);

  // 10s auto-refresh polling in the background
  useEffect(() => {
    const interval = setInterval(() => {
      loadTelemetry(false);
    }, 10000);
    return () => clearInterval(interval);
  }, [loadTelemetry]);

  return {
    telemetry,
    isLoading,
    isRefreshing,
    loadTelemetry,
  };
}
