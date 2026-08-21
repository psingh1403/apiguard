import { useState, useEffect } from 'react';
import { RateLimitPolicy, RateLimitViolation } from '../../../types/rateLimit.types';
import { rateLimitsApi } from '../../../api/rateLimits.api';
import { useToast } from '../../../hooks/useToast';

export function useRateLimits() {
  const { showToast } = useToast();
  const [policies, setPolicies] = useState<RateLimitPolicy[]>([]);
  const [violations, setViolations] = useState<RateLimitViolation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [pData, vData] = await Promise.all([
        rateLimitsApi.getPolicies(),
        rateLimitsApi.getViolations(),
      ]);
      setPolicies(pData);
      setViolations(vData);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggle = async (id: string, enabled: boolean) => {
    await rateLimitsApi.togglePolicy(id, enabled);
    showToast('info', 'Policy Updated', `Policy status toggled to ${enabled ? 'Active' : 'Disabled'}.`);
    loadData();
  };

  const handleDelete = async (id: string) => {
    await rateLimitsApi.deletePolicy(id);
    showToast('warning', 'Policy Removed', 'Rate limit policy deleted from Redis.');
    loadData();
  };

  const handleResetFilters = () => {
    setSearchQuery('');
  };

  const totalEvaluated = policies.reduce((acc, p) => acc + p.evaluatedRequests24h, 0);
  const totalBlocked = policies.reduce((acc, p) => acc + p.blockedRequests24h, 0);
  const activeCount = policies.filter((p) => p.enabled).length;

  const filteredPolicies = policies.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.scope.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return {
    policies,
    violations,
    isLoading,
    searchQuery,
    setSearchQuery,
    isCreateOpen,
    setIsCreateOpen,
    totalEvaluated,
    totalBlocked,
    activeCount,
    filteredPolicies,
    loadData,
    handleToggle,
    handleDelete,
    handleResetFilters,
  };
}
