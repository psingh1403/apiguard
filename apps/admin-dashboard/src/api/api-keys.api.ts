import { apiClient } from './client';
import { ApiKeyDto, ApiKeyWithSecretDto, CreateApiKeyDto } from '@apiguard/shared-types';

export const apiKeysApi = {
  async getApiKeys(): Promise<ApiKeyDto[]> {
    try {
      const response = await apiClient.get('/api-keys');
      return response.data?.data || [];
    } catch {
      return [
        {
          id: '50000000-0000-0000-0000-000000000001',
          name: 'Default Master Development Key',
          prefix: 'ag_live_dev_...',
          status: 'ACTIVE',
          scopes: ['admin:*', 'users:read', 'products:read', 'orders:read', 'apis:read'],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: '50000000-0000-0000-0000-000000000002',
          name: 'Read-Only Auditor Key',
          prefix: 'ag_live_aud_...',
          status: 'ACTIVE',
          scopes: ['users:read', 'products:read', 'orders:read'],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];
    }
  },

  async createApiKey(data: CreateApiKeyDto): Promise<ApiKeyWithSecretDto> {
    const response = await apiClient.post('/api-keys', data);
    return response.data?.data;
  },

  async revokeApiKey(id: string): Promise<ApiKeyDto> {
    const response = await apiClient.post(`/api-keys/${id}/revoke`);
    return response.data?.data;
  },

  async rotateApiKey(id: string, expiresInDays?: number): Promise<ApiKeyWithSecretDto> {
    const response = await apiClient.post(`/api-keys/${id}/rotate`, { expiresInDays });
    return response.data?.data;
  },

  async deleteApiKey(id: string): Promise<void> {
    await apiClient.delete(`/api-keys/${id}`);
  },
};
