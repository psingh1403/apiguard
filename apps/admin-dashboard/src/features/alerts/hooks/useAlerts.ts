import { useState, useEffect } from 'react';
import { AlertRule, AlertIncident } from '../../../types/alert.types';
import { alertsApi } from '../../../api/alerts.api';
import { useToast } from '../../../hooks/useToast';

export function useAlerts() {
  const { showToast } = useToast();
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [incidents, setIncidents] = useState<AlertIncident[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('incidents');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await alertsApi.getAlerts();
      setRules(res.rules);
      setIncidents(res.incidents);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAck = async (id: string) => {
    await alertsApi.acknowledgeIncident(id);
    showToast('info', 'Incident Acknowledged', 'Incident marked as acknowledged by operator.');
    loadData();
  };

  const handleResolve = async (id: string) => {
    await alertsApi.resolveIncident(id);
    showToast('success', 'Incident Resolved', 'Alert status moved to Resolved.');
    loadData();
  };

  const firingCount = incidents.filter((i) => i.status === 'FIRING').length;
  const ackCount = incidents.filter((i) => i.status === 'ACKNOWLEDGED').length;
  const resolvedCount = incidents.filter((i) => i.status === 'RESOLVED').length;

  return {
    rules,
    incidents,
    isLoading,
    activeTab,
    setActiveTab,
    isCreateOpen,
    setIsCreateOpen,
    firingCount,
    ackCount,
    resolvedCount,
    loadData,
    handleAck,
    handleResolve,
  };
}
