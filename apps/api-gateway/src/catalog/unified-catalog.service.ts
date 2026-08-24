import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { loadGatewayConfig } from '@apiguard/shared-config';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';

interface ServiceEndpointItem {
  name: string;
  url: string;
}

@Injectable()
export class UnifiedCatalogService {
  private logger: StructuredLogger;
  private cachedDoc: any = null;
  private lastCachedAt: number = 0;
  private cacheTtlMs = 10000; // 10s TTL

  constructor() {
    this.logger = createLogger('unified-catalog-service');
  }

  /**
   * Fetches OpenAPI 3.0 documents across all discovered microservices and dynamically aggregates them.
   */
  async getUnifiedOpenApiSpec(forceRefresh = false): Promise<any> {
    const now = Date.now();
    if (!forceRefresh && this.cachedDoc && now - this.lastCachedAt < this.cacheTtlMs) {
      return this.cachedDoc;
    }

    const config = loadGatewayConfig();
    const serviceEndpoints = await this.discoverServiceEndpoints(config);

    const unifiedDoc: any = {
      openapi: '3.0.0',
      info: {
        title: 'APIGuard Platform Unified API Catalog',
        description:
          'Comprehensive, live aggregated OpenAPI documentation across all APIGuard platform services, dynamic routes, and published APIs.',
        version: '1.0.0',
      },
      servers: [
        {
          url: `http://localhost:${config.GATEWAY_PORT}`,
          description: 'APIGuard API Gateway (Single Unified Entry Point)',
        },
      ],
      paths: {},
      components: {
        schemas: {},
        securitySchemes: {
          bearer: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
            description: 'Enter your JWT access token (e.g. from /api/v1/auth/login)',
          },
          'api-key': {
            type: 'apiKey',
            name: 'X-API-Key',
            in: 'header',
            description: 'Enter your APIGuard API Key (e.g. ag_live_...)',
          },
        },
      },
      tags: [],
    };

    const results = await Promise.allSettled(
      serviceEndpoints.map(async (svc) => {
        const res = await axios.get(svc.url, { timeout: 3500 });
        return { name: svc.name, doc: res.data };
      })
    );

    let successfullyAggregated = 0;

    for (const result of results) {
      if (result.status === 'fulfilled' && result.value?.doc) {
        const { doc, name } = result.value;
        successfullyAggregated++;

        // Merge paths
        if (doc.paths) {
          Object.assign(unifiedDoc.paths, doc.paths);
        }

        // Merge schemas
        if (doc.components?.schemas) {
          Object.assign(unifiedDoc.components.schemas, doc.components.schemas);
        }

        // Merge securitySchemes if any custom ones exist
        if (doc.components?.securitySchemes) {
          for (const [secKey, secVal] of Object.entries(doc.components.securitySchemes)) {
            if (!unifiedDoc.components.securitySchemes[secKey]) {
              unifiedDoc.components.securitySchemes[secKey] = secVal;
            }
          }
        }

        // Merge tags
        if (doc.tags && Array.isArray(doc.tags)) {
          for (const tag of doc.tags) {
            if (!unifiedDoc.tags.some((t: any) => t.name === tag.name)) {
              unifiedDoc.tags.push(tag);
            }
          }
        }
      }
    }

    this.logger.info(
      `Aggregated OpenAPI specifications: ${successfullyAggregated}/${serviceEndpoints.length} services loaded successfully`
    );

    this.cachedDoc = unifiedDoc;
    this.lastCachedAt = now;
    return unifiedDoc;
  }

  /**
   * Discovers service endpoints dynamically from api-management-service with fallback to static core configuration.
   */
  private async discoverServiceEndpoints(config: any): Promise<ServiceEndpointItem[]> {
    try {
      const res = await axios.get(`${config.API_MANAGEMENT_SERVICE_URL}/api/v1/services`, {
        timeout: 2500,
      });

      const services = res.data?.data;
      if (Array.isArray(services) && services.length > 0) {
        return services.map((svc: any) => ({
          name: svc.name,
          url:
            svc.openApiUrl ||
            (svc.baseUrl ? `${svc.baseUrl}/openapi.json` : `http://${svc.host}:${svc.port}/openapi.json`),
        }));
      }
    } catch {
      this.logger.warn(
        'Dynamic service discovery from api-management-service unavailable, falling back to core platform configuration'
      );
    }

    // Default core fallback endpoints
    return [
      { name: 'User Service', url: `${config.USER_SERVICE_URL}/openapi.json` },
      { name: 'Product Service', url: `${config.PRODUCT_SERVICE_URL}/openapi.json` },
      { name: 'Order Service', url: `${config.ORDER_SERVICE_URL}/openapi.json` },
      { name: 'API Management Service', url: `${config.API_MANAGEMENT_SERVICE_URL}/openapi.json` },
    ];
  }

  async getCatalogSummary(): Promise<any[]> {
    const config = loadGatewayConfig();
    try {
      const res = await axios.get(`${config.API_MANAGEMENT_SERVICE_URL}/api/v1/apis`, {
        timeout: 3000,
      });
      return res.data?.data?.items || [];
    } catch {
      return [];
    }
  }
}
