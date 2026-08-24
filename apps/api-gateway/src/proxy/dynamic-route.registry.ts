import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import axios from 'axios';
import { loadGatewayConfig } from '@apiguard/shared-config';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';
import type { RouteDto } from '@apiguard/shared-types';

export interface MatchedRouteResult {
  route: RouteDto;
  targetUrl: string;
  serviceName: string;
}

@Injectable()
export class DynamicRouteRegistry implements OnModuleInit, OnModuleDestroy {
  private redisSubscriber: Redis;
  private logger: StructuredLogger;
  private routes: RouteDto[] = [];
  private apiMgmtUrl: string;

  constructor() {
    this.logger = createLogger('gateway-dynamic-routes');
    const config = loadGatewayConfig();
    this.apiMgmtUrl = config.API_MANAGEMENT_SERVICE_URL;

    this.redisSubscriber = new Redis(config.REDIS_URL, {
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      retryStrategy: (times) => Math.min(times * 100, 3000),
    });
  }

  async onModuleInit() {
    // Initial route table loading
    await this.reloadRoutes();

    // Subscribe to Redis Invalidation channel
    try {
      await this.redisSubscriber.subscribe('apiguard:events:routes');
      this.redisSubscriber.on('message', async (channel, message) => {
        if (channel === 'apiguard:events:routes') {
          this.logger.info(`Received route invalidation event from Redis: ${message}`);
          await this.reloadRoutes();
        }
      });
    } catch (error) {
      this.logger.error('Failed to subscribe to Redis route invalidation channel', error);
    }
  }

  async onModuleDestroy() {
    await this.redisSubscriber.quit();
  }

  async reloadRoutes(): Promise<void> {
    try {
      const response = await axios.get(`${this.apiMgmtUrl}/api/v1/routes/active`, {
        timeout: 2500,
      });

      if (response.data?.data && Array.isArray(response.data.data)) {
        this.routes = response.data.data;
        this.logger.info(`Loaded ${this.routes.length} dynamic routes from api-management-service`);
        return;
      }
    } catch (error) {
      this.logger.warn('Could not fetch active routes from api-management-service, using default route table');
    }

    // Default fallback routes if api-management-service is still starting up
    if (this.routes.length === 0) {
      const config = loadGatewayConfig();
      const mgmtEndpoints = [
        'services',
        'apis',
        'api-keys',
        'routes',
        'rate-limits',
        'consumers',
        'analytics',
        'logs',
        'observability',
        'alerts',
        'settings',
        'dashboard',
        'audit',
      ];

      this.routes = [
        {
          id: 'def-1',
          name: 'User Auth Flow',
          path: '/api/v1/auth',
          method: 'ALL' as any,
          serviceId: 'user-service',
          serviceName: 'user-service',
          targetUrl: `${config.USER_SERVICE_URL}/api/v1/auth`,
          authType: 'NONE',
          timeoutMs: 5000,
          retryCount: 2,
          corsEnabled: true,
          enabled: true,
          plugins: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: 'def-2',
          name: 'User Profile',
          path: '/api/v1/users',
          method: 'ALL' as any,
          serviceId: 'user-service',
          serviceName: 'user-service',
          targetUrl: `${config.USER_SERVICE_URL}/api/v1/users`,
          authType: 'JWT',
          timeoutMs: 5000,
          retryCount: 2,
          corsEnabled: true,
          enabled: true,
          plugins: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: 'def-3',
          name: 'Products API',
          path: '/api/v1/products',
          method: 'ALL' as any,
          serviceId: 'product-service',
          serviceName: 'product-service',
          targetUrl: `${config.PRODUCT_SERVICE_URL}/api/v1/products`,
          authType: 'NONE',
          timeoutMs: 5000,
          retryCount: 2,
          corsEnabled: true,
          enabled: true,
          plugins: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: 'def-4',
          name: 'Orders API',
          path: '/api/v1/orders',
          method: 'ALL' as any,
          serviceId: 'order-service',
          serviceName: 'order-service',
          targetUrl: `${config.ORDER_SERVICE_URL}/api/v1/orders`,
          authType: 'JWT',
          timeoutMs: 8000,
          retryCount: 2,
          corsEnabled: true,
          enabled: true,
          plugins: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: 'def-admin-users',
          name: 'Admin User Management API',
          path: '/api/v1/admin/users',
          method: 'ALL' as any,
          serviceId: 'user-service',
          serviceName: 'user-service',
          targetUrl: `${config.USER_SERVICE_URL}/api/v1/admin/users`,
          authType: 'JWT',
          timeoutMs: 5000,
          retryCount: 2,
          corsEnabled: true,
          enabled: true,
          plugins: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: 'def-account',
          name: 'Account Security Center',
          path: '/api/v1/account',
          method: 'ALL' as any,
          serviceId: 'user-service',
          serviceName: 'user-service',
          targetUrl: `${config.USER_SERVICE_URL}/api/v1/account`,
          authType: 'JWT',
          timeoutMs: 5000,
          retryCount: 2,
          corsEnabled: true,
          enabled: true,
          plugins: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: 'def-categories',
          name: 'Product Categories API',
          path: '/api/v1/categories',
          method: 'ALL' as any,
          serviceId: 'product-service',
          serviceName: 'product-service',
          targetUrl: `${config.PRODUCT_SERVICE_URL}/api/v1/categories`,
          authType: 'NONE',
          timeoutMs: 5000,
          retryCount: 2,
          corsEnabled: true,
          enabled: true,
          plugins: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: 'def-inventory',
          name: 'Inventory Stock API',
          path: '/api/v1/inventory',
          method: 'ALL' as any,
          serviceId: 'product-service',
          serviceName: 'product-service',
          targetUrl: `${config.PRODUCT_SERVICE_URL}/api/v1/inventory`,
          authType: 'JWT',
          timeoutMs: 5000,
          retryCount: 2,
          corsEnabled: true,
          enabled: true,
          plugins: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        ...mgmtEndpoints.map((ep, idx) => ({
          id: `def-mgmt-${idx}`,
          name: `Management ${ep} API`,
          path: `/api/v1/${ep}`,
          method: 'ALL' as any,
          serviceId: 'api-management-service',
          serviceName: 'api-management-service',
          targetUrl: `${config.API_MANAGEMENT_SERVICE_URL}/api/v1/${ep}`,
          authType: 'JWT' as const,
          timeoutMs: 5000,
          retryCount: 2,
          corsEnabled: true,
          enabled: true,
          plugins: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })),
      ];
    }
  }

  match(method: string, incomingPath: string): MatchedRouteResult | null {
    const cleanPath = incomingPath.split('?')[0];
    const normalized = cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`;

    // Sort routes by path length descending (longest prefix match first)
    const sorted = [...this.routes].sort((a, b) => b.path.length - a.path.length);

    for (const route of sorted) {
      if (!route.enabled) continue;

      // Method check
      if (route.method !== 'ALL' && route.method !== method.toUpperCase()) {
        continue;
      }

      // Exact or prefix match
      if (normalized === route.path || normalized.startsWith(`${route.path}/`)) {
        const subPath = normalized.substring(route.path.length);
        const baseTarget = route.targetUrl.replace(/\/+$/, '');
        const targetUrl = `${baseTarget}${subPath}`;

        return {
          route,
          targetUrl,
          serviceName: route.serviceName || route.serviceId || 'downstream-service',
        };
      }
    }

    return null;
  }

  getAllRoutes(): RouteDto[] {
    return this.routes;
  }
}
