import { useState, useEffect } from 'react';
import { Route } from '../../../types/route.types';
import { BackendService } from '../../../types/service.types';
import { routesApi } from '../../../api/routes.api';
import { servicesApi } from '../../../api/services.api';
import { useToast } from '../../../hooks/useToast';

export function useRoutes() {
  const { showToast } = useToast();
  const [routes, setRoutes] = useState<Route[]>([]);
  const [services, setServices] = useState<BackendService[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [authFilter, setAuthFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  useEffect(() => {
    servicesApi.getServices().then((svcList) => setServices(svcList || []));
  }, []);

  const loadRoutes = async () => {
    setIsLoading(true);
    try {
      const data = await routesApi.getRoutes({
        search: searchQuery,
        method: methodFilter,
        serviceId: serviceFilter,
        authType: authFilter,
        enabled: statusFilter === 'ALL' ? undefined : statusFilter === 'ACTIVE',
      });
      setRoutes(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRoutes();
  }, [searchQuery, methodFilter, serviceFilter, authFilter, statusFilter]);

  const handleToggle = async (id: string, enabled: boolean) => {
    await routesApi.toggleRoute(id, enabled);
    showToast('info', 'Route Updated', `Route status toggled to ${enabled ? 'Active' : 'Disabled'}.`);
    loadRoutes();
    if (selectedRoute?.id === id) {
      setSelectedRoute((prev) => (prev ? { ...prev, enabled } : null));
    }
  };

  const handleDelete = async (id: string) => {
    await routesApi.deleteRoute(id);
    showToast('warning', 'Route Removed', 'Route configuration has been deleted.');
    loadRoutes();
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setMethodFilter('ALL');
    setServiceFilter('ALL');
    setAuthFilter('ALL');
    setStatusFilter('ALL');
  };

  return {
    routes,
    services,
    isLoading,
    searchQuery,
    setSearchQuery,
    methodFilter,
    setMethodFilter,
    serviceFilter,
    setServiceFilter,
    authFilter,
    setAuthFilter,
    statusFilter,
    setStatusFilter,
    isCreateOpen,
    setIsCreateOpen,
    selectedRoute,
    setSelectedRoute,
    isDetailsOpen,
    setIsDetailsOpen,
    loadRoutes,
    handleToggle,
    handleDelete,
    handleResetFilters,
  };
}
