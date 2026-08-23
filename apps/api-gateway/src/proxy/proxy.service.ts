import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { loadGatewayConfig } from '@apiguard/shared-config';
import { ResilientHttpClient } from '@apiguard/shared-utils';
import { createErrorResponse } from '@apiguard/shared-utils';
import { StructuredLogger } from '@apiguard/shared-logger';
import { AxiosRequestConfig } from 'axios';
import type { Request, Response } from 'express';

@Injectable()
export class ProxyService {
  private userClient: ResilientHttpClient;
  private productClient: ResilientHttpClient;
  private orderClient: ResilientHttpClient;
  private apiMgmtClient: ResilientHttpClient;
  private logger = new StructuredLogger('proxy-service');

  constructor() {
    const config = loadGatewayConfig();

    this.userClient = new ResilientHttpClient({
      baseURL: config.USER_SERVICE_URL,
      timeoutMs: 5000,
      maxRetries: 2,
    });

    this.productClient = new ResilientHttpClient({
      baseURL: config.PRODUCT_SERVICE_URL,
      timeoutMs: 5000,
      maxRetries: 2,
    });

    this.orderClient = new ResilientHttpClient({
      baseURL: config.ORDER_SERVICE_URL,
      timeoutMs: 5000,
      maxRetries: 2,
    });

    this.apiMgmtClient = new ResilientHttpClient({
      baseURL: config.API_MANAGEMENT_SERVICE_URL,
      timeoutMs: 5000,
      maxRetries: 2,
    });
  }

  private resolveClient(rawPath: string): { client: ResilientHttpClient; serviceName: string } {
    // Normalize path to always start with /api/v1
    const normalized = rawPath.startsWith('/api/v1')
      ? rawPath
      : `/api/v1${rawPath.startsWith('/') ? '' : '/'}${rawPath}`;

    if (
      normalized.startsWith('/api/v1/auth') ||
      normalized.startsWith('/api/v1/users') ||
      normalized.startsWith('/api/v1/admin') ||
      normalized.startsWith('/api/v1/account')
    ) {
      return { client: this.userClient, serviceName: 'user-service' };
    }
    if (
      normalized.startsWith('/api/v1/products') ||
      normalized.startsWith('/api/v1/categories') ||
      normalized.startsWith('/api/v1/inventory')
    ) {
      return { client: this.productClient, serviceName: 'product-service' };
    }
    if (normalized.startsWith('/api/v1/orders')) {
      return { client: this.orderClient, serviceName: 'order-service' };
    }
    if (
      normalized.startsWith('/api/v1/services') ||
      normalized.startsWith('/api/v1/apis') ||
      normalized.startsWith('/api/v1/api-keys') ||
      normalized.startsWith('/api/v1/consumers')
    ) {
      return { client: this.apiMgmtClient, serviceName: 'api-management-service' };
    }

    throw new HttpException(
      createErrorResponse('NOT_FOUND', `No downstream service mapped for path: ${rawPath}`, 404, 'req_gateway'),
      HttpStatus.NOT_FOUND
    );
  }

  async forward(req: Request, res: Response): Promise<void> {
    const rawPath = req.originalUrl || req.url || req.path;
    const cleanPath = rawPath.split('?')[0];
    const { client, serviceName } = this.resolveClient(cleanPath);

    const requestId = (req.headers['x-request-id'] as string) || 'req_gateway';
    const correlationId = (req.headers['x-correlation-id'] as string) || 'corr_gateway';

    const headers: Record<string, string> = {
      'x-request-id': requestId,
      'x-correlation-id': correlationId,
      'content-type': (req.headers['content-type'] as string) || 'application/json',
      accept: 'application/json',
    };

    if (req.headers['x-user-id']) {
      headers['x-user-id'] = req.headers['x-user-id'] as string;
    }
    if (req.headers['x-user-email']) {
      headers['x-user-email'] = req.headers['x-user-email'] as string;
    }
    if (req.headers['x-user-roles']) {
      headers['x-user-roles'] = req.headers['x-user-roles'] as string;
    }
    if (req.headers['x-api-key-id']) {
      headers['x-api-key-id'] = req.headers['x-api-key-id'] as string;
    }
    if (req.headers['x-scopes']) {
      headers['x-scopes'] = req.headers['x-scopes'] as string;
    }
    if (req.headers['x-auth-type']) {
      headers['x-auth-type'] = req.headers['x-auth-type'] as string;
    }
    if (req.headers['authorization']) {
      headers['authorization'] = req.headers['authorization'] as string;
    }

    // Ensure downstream url receives /api/v1 prefix without query string collisions
    const targetUrl = cleanPath.startsWith('/api/v1')
      ? cleanPath
      : `/api/v1${cleanPath.startsWith('/') ? '' : '/'}${cleanPath}`;

    const config: AxiosRequestConfig = {
      method: req.method as any,
      url: targetUrl,
      headers,
      data: req.body,
      params: req.query,
      validateStatus: () => true, // Forward all status codes from downstream
    };

    try {
      const response = await client.request(config, { correlationId, requestId });
      res.status(response.status).json(response.data);
    } catch (error: any) {
      this.logger.error(`Failed to forward request to ${serviceName}`, error, {
        path: cleanPath,
        method: req.method,
        requestId,
        correlationId,
      });

      if (error.response) {
        res.status(error.response.status).json(error.response.data);
      } else {
        res.status(HttpStatus.SERVICE_UNAVAILABLE).json(
          createErrorResponse(
            'SERVICE_UNAVAILABLE',
            `Downstream service '${serviceName}' is currently unavailable`,
            HttpStatus.SERVICE_UNAVAILABLE,
            requestId,
            null,
            cleanPath,
            correlationId
          )
        );
      }
    }
  }
}
