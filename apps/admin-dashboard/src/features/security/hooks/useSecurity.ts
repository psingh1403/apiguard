import { useState, useEffect } from 'react';
import { SecurityEvent, SecurityKPIs } from '../../../types/security.types';
import { securityApi } from '../../../api/security.api';

export function useSecurity() {
  const [activeTab, setActiveTab] = useState<'keys' | 'rbac' | 'events'>('keys');
  const [kpis, setKpis] = useState<SecurityKPIs | null>(null);
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');

  const [selectedEvent, setSelectedEvent] = useState<SecurityEvent | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await securityApi.getSecurityData();
      setKpis(res.kpis);
      setEvents(res.events);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredEvents = events.filter((e) => {
    const matchesSearch =
      e.eventName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.sourceIp.includes(searchQuery) ||
      e.targetRoute.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSeverity = severityFilter === 'ALL' || e.severity === severityFilter;
    return matchesSearch && matchesSeverity;
  });

  const handleOpenEvent = (e: SecurityEvent) => {
    setSelectedEvent(e);
    setIsDetailsOpen(true);
  };

  const handleCloseEvent = () => {
    setIsDetailsOpen(false);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSeverityFilter('ALL');
  };

  return {
    activeTab,
    setActiveTab,
    kpis,
    events,
    isLoading,
    searchQuery,
    setSearchQuery,
    severityFilter,
    setSeverityFilter,
    selectedEvent,
    isDetailsOpen,
    filteredEvents,
    loadData,
    handleOpenEvent,
    handleCloseEvent,
    handleResetFilters,
  };
}
