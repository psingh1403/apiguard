import { useState, useEffect } from 'react';
import { ApiDefinitionDto } from '@apiguard/shared-types';
import { apisApi } from '../../../api/apis.api';

export function useApis() {
  const [apis, setApis] = useState<ApiDefinitionDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [selectedApi, setSelectedApi] = useState<ApiDefinitionDto | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const loadApis = async () => {
    setIsLoading(true);
    try {
      const data = await apisApi.getApis();
      setApis(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadApis();
  }, []);

  const filteredApis = apis.filter((api) => {
    const q = searchQuery.toLowerCase();
    return (
      api.name.toLowerCase().includes(q) ||
      api.basePath.toLowerCase().includes(q) ||
      (api.serviceName && api.serviceName.toLowerCase().includes(q))
    );
  });

  const handleOpenApi = (api: ApiDefinitionDto) => {
    setSelectedApi(api);
    setIsDrawerOpen(true);
  };

  const handleCloseApi = () => {
    setIsDrawerOpen(false);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
  };

  return {
    apis,
    isLoading,
    searchQuery,
    setSearchQuery,
    viewMode,
    setViewMode,
    selectedApi,
    isDrawerOpen,
    filteredApis,
    loadApis,
    handleOpenApi,
    handleCloseApi,
    handleResetFilters,
  };
}
