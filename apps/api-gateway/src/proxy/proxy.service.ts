import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { DynamicRouteRegistry } from './dynamic-route.registry';
import { ResilientHttpClient, createErrorResponse } from '@apiguard/shared-utils';
import { StructuredLogger } from '@apiguard/shared-logger';
import { AxiosRequestConfig } from 'axios';
import type { Request, Response } from 'express';

@Injectable()
export class ProxyService {
  private logger = new StructuredLogger('proxy-service');
  private httpClientCache = new Map<string, ResilientHttpClient>();

  constructor(private readonly dynamicRouteRegistry: DynamicRouteRegistry) {}

  private getClient(targetBaseUrl: string, timeoutMs = 5000, maxRetries = 2): ResilientHttpClient {
    const key = `${targetBaseUrl}:${timeoutMs}:${maxRetries}`;
    let client = this.httpClientCache.get(key);
    if (!client) {
      client = new ResilientHttpClient({
        baseURL: targetBaseUrl,
        timeoutMs,
        maxRetries,
      });
      this.httpClientCache.set(key, client);
    }
    return client;
  }

  async forward(req: Request, res: Response): Promise<void> {
    const rawPath = req.originalUrl || req.url || req.path;
    const cleanPath = rawPath.split('?')[0];

    const match = this.dynamicRouteRegistry.match(req.method, cleanPath);
    if (!match) {
      throw new HttpException(
        createErrorResponse('NOT_FOUND', `No downstream route mapped for ${req.method} ${cleanPath}`, 404, 'req_gateway'),
        HttpStatus.NOT_FOUND
      );
    }

    const { route, targetUrl, serviceName } = match;
    const requestId = (req.headers['x-request-id'] as string) || 'req_gateway';
    const correlationId = (req.headers['x-correlation-id'] as string) || 'corr_gateway';

    const headers: Record<string, string> = {
      'x-request-id': requestId,
      'x-correlation-id': correlationId,
      'content-type': (req.headers['content-type'] as string) || 'application/json',
      accept: 'application/json',
    };

    if (req.headers['x-user-id']) headers['x-user-id'] = req.headers['x-user-id'] as string;
    if (req.headers['x-user-email']) headers['x-user-email'] = req.headers['x-user-email'] as string;
    if (req.headers['x-user-roles']) headers['x-user-roles'] = req.headers['x-user-roles'] as string;
    if (req.headers['x-api-key-id']) headers['x-api-key-id'] = req.headers['x-api-key-id'] as string;
    if (req.headers['x-scopes']) headers['x-scopes'] = req.headers['x-scopes'] as string;
    if (req.headers['x-auth-type']) headers['x-auth-type'] = req.headers['x-auth-type'] as string;
    if (req.headers['authorization']) headers['authorization'] = req.headers['authorization'] as string;

    const parsedTarget = new URL(targetUrl);
    const client = this.getClient(parsedTarget.origin, route.timeoutMs || 5000, route.retryCount || 2);

    const config: AxiosRequestConfig = {
      method: req.method as any,
      url: `${parsedTarget.pathname}${parsedTarget.search}`,
      headers,
      data: req.body,
      params: req.query,
      validateStatus: () => true,
    };

    try {
      const response = await client.request(config, { correlationId, requestId });
      res.status(response.status).json(response.data);
    } catch (error: any) {
      this.logger.error(`Failed to forward request to ${serviceName}`, error, {
        path: cleanPath,
        method: req.method,
        targetUrl,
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
