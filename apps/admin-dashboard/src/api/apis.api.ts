import { apiClient } from './client';
import { ApiDefinitionDto, ApiVersionDto } from '@apiguard/shared-types';

export const apisApi = {
  async getApis(params?: { search?: string; status?: string; serviceId?: string }): Promise<ApiDefinitionDto[]> {
    try {
      const response = await apiClient.get('/apis', { params });
      return response.data?.data?.items || response.data?.data || [];
    } catch {
      // Fallback seed catalog for offline/preview
      return [
        {
          id: '40000000-0000-0000-0000-000000000001',
          name: 'Auth API',
          slug: 'auth-api',
          description: 'User registration, login, and JWT token refresh',
          serviceId: '30000000-0000-0000-0000-000000000001',
          serviceName: 'User Service',
          basePath: '/api/v1/auth',
          upstreamUrl: 'http://localhost:3001/api/v1/auth',
          version: 'v1',
          status: 'ACTIVE',
          authenticationRequired: false,
          rateLimitEnabled: true,
          openApiUrl: 'http://localhost:3001/openapi.json',
          healthCheckUrl: 'http://localhost:3001/health',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: '40000000-0000-0000-0000-000000000002',
          name: 'Users API',
          slug: 'users-api',
          description: 'User profile management and admin user operations',
          serviceId: '30000000-0000-0000-0000-000000000001',
          serviceName: 'User Service',
          basePath: '/api/v1/users',
          upstreamUrl: 'http://localhost:3001/api/v1/users',
          version: 'v1',
          status: 'ACTIVE',
          authenticationRequired: true,
          rateLimitEnabled: true,
          openApiUrl: 'http://localhost:3001/openapi.json',
          healthCheckUrl: 'http://localhost:3001/health',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: '40000000-0000-0000-0000-000000000003',
          name: 'Products API',
          slug: 'products-api',
          description: 'Product catalog exploration, category taxonomy, and stock query',
          serviceId: '30000000-0000-0000-0000-000000000002',
          serviceName: 'Product Service',
          basePath: '/api/v1/products',
          upstreamUrl: 'http://localhost:3002/api/v1/products',
          version: 'v1',
          status: 'ACTIVE',
          authenticationRequired: false,
          rateLimitEnabled: true,
          openApiUrl: 'http://localhost:3002/openapi.json',
          healthCheckUrl: 'http://localhost:3002/health',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: '40000000-0000-0000-0000-000000000006',
          name: 'Orders API',
          slug: 'orders-api',
          description: 'Order placement, status auditing, and Saga fulfillment',
          serviceId: '30000000-0000-0000-0000-000000000003',
          serviceName: 'Order Service',
          basePath: '/api/v1/orders',
          upstreamUrl: 'http://localhost:3003/api/v1/orders',
          version: 'v1',
          status: 'ACTIVE',
          authenticationRequired: true,
          rateLimitEnabled: true,
          openApiUrl: 'http://localhost:3003/openapi.json',
          healthCheckUrl: 'http://localhost:3003/health',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];
    }
  },

  async getApiById(id: string): Promise<ApiDefinitionDto> {
    const response = await apiClient.get(`/apis/${id}`);
    return response.data?.data;
  },

  async getApiVersions(apiId: string): Promise<ApiVersionDto[]> {
    try {
      const response = await apiClient.get(`/apis/${apiId}/versions`);
      return response.data?.data || [];
    } catch {
      return [{ id: 'v1', apiId, version: 'v1', status: 'ACTIVE', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
    }
  },

  async getApiOpenApi(id: string): Promise<any> {
    try {
      const response = await apiClient.get(`/apis/${id}/openapi`);
      return response.data?.data;
    } catch {
      return null;
    }
  },

  async getApiEndpoints(id: string): Promise<any[]> {
    try {
      const response = await apiClient.get(`/apis/${id}/endpoints`);
      return response.data?.data || [];
    } catch {
      return [];
    }
  },

  async diffApiSchema(id: string, targetSchema: any): Promise<any> {
    const response = await apiClient.post(`/apis/${id}/diff`, { targetSchema });
    return response.data?.data;
  },

  async diffSchemas(sourceSchema: any, targetSchema: any): Promise<any> {
    const response = await apiClient.post('/apis/diff-schemas', { sourceSchema, targetSchema });
    return response.data?.data;
  },
};
