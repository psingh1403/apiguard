import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { AxiosRequestConfig } from 'axios';
import { loadGatewayConfig } from '@apiguard/shared-config';
import { createLogger, StructuredLogger } from '@apiguard/shared-logger';
import { createErrorResponse, ResilientHttpClient } from '@apiguard/shared-utils';
import { Request, Response } from 'express';

@Injectable()
export class ProxyService {
  private logger: StructuredLogger;
  private userClient: ResilientHttpClient;
  private productClient: ResilientHttpClient;
  private orderClient: ResilientHttpClient;
  private apiMgmtClient: ResilientHttpClient;

  constructor() {
    this.logger = createLogger('api-gateway-proxy');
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
      timeoutMs: 6000,
      maxRetries: 2,
    });
    this.apiMgmtClient = new ResilientHttpClient({
      baseURL: config.API_MANAGEMENT_SERVICE_URL,
      timeoutMs: 5000,
      maxRetries: 2,
    });
  }

  private resolveClient(path: string): { client: ResilientHttpClient; serviceName: string } {
    if (path.startsWith('/api/v1/auth') || path.startsWith('/api/v1/users')) {
      return { client: this.userClient, serviceName: 'user-service' };
    }
    if (
      path.startsWith('/api/v1/products') ||
      path.startsWith('/api/v1/categories') ||
      path.startsWith('/api/v1/inventory')
    ) {
      return { client: this.productClient, serviceName: 'product-service' };
    }
    if (path.startsWith('/api/v1/orders')) {
      return { client: this.orderClient, serviceName: 'order-service' };
    }
    if (
      path.startsWith('/api/v1/services') ||
      path.startsWith('/api/v1/apis') ||
      path.startsWith('/api/v1/api-keys')
    ) {
      return { client: this.apiMgmtClient, serviceName: 'api-management-service' };
    }

    throw new HttpException(
      createErrorResponse('NOT_FOUND', `No downstream service mapped for path: ${path}`, 404, 'req_gateway'),
      HttpStatus.NOT_FOUND
    );
  }

  async forward(req: Request, res: Response): Promise<void> {
    const path = req.path;
    const { client, serviceName } = this.resolveClient(path);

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

    const config: AxiosRequestConfig = {
      method: req.method as any,
      url: req.originalUrl,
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
        path,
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
            path,
            correlationId
          )
        );
      }
    }
  }
}
