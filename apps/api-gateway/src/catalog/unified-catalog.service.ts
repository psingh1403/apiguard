import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { loadGatewayConfig } from '@apiguard/shared-config';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';

@Injectable()
export class UnifiedCatalogService {
  private logger: StructuredLogger;

  constructor() {
    this.logger = createLogger('unified-catalog-service');
  }

  async getUnifiedOpenApiSpec(): Promise<any> {
    const config = loadGatewayConfig();
    const serviceEndpoints = [
      { name: 'User Service', url: `${config.USER_SERVICE_URL}/openapi.json` },
      { name: 'Product Service', url: `${config.PRODUCT_SERVICE_URL}/openapi.json` },
      { name: 'Order Service', url: `${config.ORDER_SERVICE_URL}/openapi.json` },
      { name: 'API Management Service', url: `${config.API_MANAGEMENT_SERVICE_URL}/openapi.json` },
    ];

    const unifiedDoc: any = {
      openapi: '3.0.0',
      info: {
        title: 'APIGuard Platform Unified API Catalog',
        description: 'Comprehensive, live aggregated OpenAPI documentation across all APIGuard platform services and APIs.',
        version: '1.0.0',
      },
      servers: [
        {
          url: `http://localhost:${config.GATEWAY_PORT}`,
          description: 'APIGuard API Gateway (Single Entry Point)',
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
            description: 'Enter your JWT access token',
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
        const res = await axios.get(svc.url, { timeout: 3000 });
        return { name: svc.name, doc: res.data };
      })
    );

    for (const result of results) {
      if (result.status === 'fulfilled' && result.value?.doc) {
        const { doc } = result.value;

        // Merge paths
        if (doc.paths) {
          Object.assign(unifiedDoc.paths, doc.paths);
        }

        // Merge schemas
        if (doc.components?.schemas) {
          Object.assign(unifiedDoc.components.schemas, doc.components.schemas);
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

    return unifiedDoc;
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
