import { useState, useEffect } from 'react';
import { Consumer } from '../../../types/consumer.types';
import { consumersApi } from '../../../api/consumers.api';

export function useConsumers() {
  const [consumers, setConsumers] = useState<Consumer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState('ALL');

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedConsumer, setSelectedConsumer] = useState<Consumer | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const loadConsumers = async () => {
    setIsLoading(true);
    try {
      const data = await consumersApi.getConsumers();
      setConsumers(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadConsumers();
  }, []);

  const filtered = consumers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTier = tierFilter === 'ALL' || c.tier === tierFilter;
    return matchesSearch && matchesTier;
  });

  const handleOpenConsumer = (c: Consumer) => {
    setSelectedConsumer(c);
    setIsDetailsOpen(true);
  };

  const handleCloseConsumer = () => {
    setIsDetailsOpen(false);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setTierFilter('ALL');
  };

  return {
    consumers,
    isLoading,
    searchQuery,
    setSearchQuery,
    tierFilter,
    setTierFilter,
    isCreateOpen,
    setIsCreateOpen,
    selectedConsumer,
    isDetailsOpen,
    filtered,
    loadConsumers,
    handleOpenConsumer,
    handleCloseConsumer,
    handleResetFilters,
  };
}
