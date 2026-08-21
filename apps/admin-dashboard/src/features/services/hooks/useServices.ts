import { useState, useEffect } from 'react';
import { BackendService } from '../../../types/service.types';
import { servicesApi } from '../../../api/services.api';

export function useServices() {
  const [services, setServices] = useState<BackendService[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const loadServices = async () => {
    setIsLoading(true);
    try {
      const data = await servicesApi.getServices();
      setServices(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const filteredServices = services.filter((s) => {
    const matchesQuery =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.baseUrl.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter.toLowerCase();
    return matchesQuery && matchesStatus;
  });

  const handleOpenDetails = (id: string) => {
    setSelectedServiceId(id);
    setIsDetailsOpen(true);
  };

  const handleCloseDetails = () => {
    setIsDetailsOpen(false);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
  };

  return {
    services,
    isLoading,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    viewMode,
    setViewMode,
    selectedServiceId,
    isDetailsOpen,
    filteredServices,
    loadServices,
    handleOpenDetails,
    handleCloseDetails,
    handleResetFilters,
  };
}
