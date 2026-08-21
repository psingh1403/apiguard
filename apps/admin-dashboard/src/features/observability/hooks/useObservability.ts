import { useState, useEffect } from 'react';
import { ObservabilityTelemetry } from '../../../types/observability.types';
import { observabilityApi } from '../../../api/observability.api';

export function useObservability() {
  const [telemetry, setTelemetry] = useState<ObservabilityTelemetry | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadTelemetry = async () => {
    setIsLoading(true);
    try {
      const data = await observabilityApi.getTelemetry();
      setTelemetry(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTelemetry();
  }, []);

  return {
    telemetry,
    isLoading,
    loadTelemetry,
  };
}
