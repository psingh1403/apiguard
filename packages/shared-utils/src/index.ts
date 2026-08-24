import * as crypto from 'crypto';
import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';
import { ApiResponse, ApiErrorResponse, StandardErrorCode } from '@apiguard/shared-types';

export function generateRequestId(): string {
  return `req_${crypto.randomBytes(8).toString('hex')}`;
}

export function generateTraceId(): string {
  return crypto.randomBytes(16).toString('hex');
}

export function generateSpanId(): string {
  return crypto.randomBytes(8).toString('hex');
}

export function generateCorrelationId(): string {
  return `corr_${crypto.randomBytes(12).toString('hex')}`;
}

export function hashApiKey(rawKey: string): string {
  return crypto.createHash('sha256').update(rawKey.trim()).digest('hex');
}

export function generateApiKey(prefix = 'ag_live'): {
  rawKey: string;
  keyHash: string;
  keyPrefix: string;
} {
  const randomPart = crypto.randomBytes(24).toString('hex');
  const rawKey = `${prefix}_${randomPart}`;
  const keyHash = hashApiKey(rawKey);
  const keyPrefix = `${prefix}_${randomPart.slice(0, 4)}...`;

  return {
    rawKey,
    keyHash,
    keyPrefix,
  };
}

export function createSuccessResponse<T>(
  data: T,
  requestId: string,
  durationOrMeta?: number | Record<string, unknown>,
  correlationId?: string
): ApiResponse<T> {
  const extraMeta = typeof durationOrMeta === 'object' && durationOrMeta !== null ? durationOrMeta : {};
  const durationMs = typeof durationOrMeta === 'number' ? durationOrMeta : undefined;

  return {
    success: true,
    data,
    meta: {
      requestId,
      ...(correlationId ? { correlationId } : {}),
      timestamp: new Date().toISOString(),
      ...(durationMs !== undefined ? { durationMs } : {}),
      ...extraMeta,
    },
  };
}

export function createErrorResponse(
  code: StandardErrorCode | string,
  message: string,
  statusCode: number,
  requestId: string,
  details?: Record<string, unknown> | unknown[] | null,
  path?: string,
  correlationId?: string
): ApiErrorResponse {
  return {
    success: false,
    error: {
      code,
      message,
      statusCode,
      requestId,
      ...(correlationId ? { correlationId } : {}),
      details: details ?? null,
      ...(path ? { path } : {}),
      timestamp: new Date().toISOString(),
    },
  };
}

// -------------------------------------------------------------------------
// Resilient Service-to-Service HTTP Client (Retries, Circuit Breaker, Headers)
// -------------------------------------------------------------------------

export interface ResilientClientOptions {
  baseURL: string;
  timeoutMs?: number;
  maxRetries?: number;
  circuitBreakerThreshold?: number; // consecutive failures to trip circuit
  circuitBreakerResetTimeoutMs?: number;
}

export enum CircuitState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN',
}

export class ResilientHttpClient {
  private client: AxiosInstance;
  private maxRetries: number;
  private circuitState: CircuitState = CircuitState.CLOSED;
  private failureCount = 0;
  private failureThreshold: number;
  private resetTimeoutMs: number;
  private lastStateChange: number = Date.now();

  constructor(options: ResilientClientOptions) {
    this.maxRetries = options.maxRetries ?? 3;
    this.failureThreshold = options.circuitBreakerThreshold ?? 5;
    this.resetTimeoutMs = options.circuitBreakerResetTimeoutMs ?? 10000;

    this.client = axios.create({
      baseURL: options.baseURL,
      timeout: options.timeoutMs ?? 5000,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });
  }

  public getCircuitState(): CircuitState {
    if (this.circuitState === CircuitState.OPEN) {
      const elapsed = Date.now() - this.lastStateChange;
      if (elapsed > this.resetTimeoutMs) {
        this.circuitState = CircuitState.HALF_OPEN;
        this.lastStateChange = Date.now();
      }
    }
    return this.circuitState;
  }

  private recordSuccess(): void {
    this.failureCount = 0;
    if (this.circuitState === CircuitState.HALF_OPEN) {
      this.circuitState = CircuitState.CLOSED;
      this.lastStateChange = Date.now();
    }
  }

  private recordFailure(): void {
    this.failureCount++;
    if (this.failureCount >= this.failureThreshold || this.circuitState === CircuitState.HALF_OPEN) {
      this.circuitState = CircuitState.OPEN;
      this.lastStateChange = Date.now();
    }
  }

  public async request<T = unknown>(
    config: AxiosRequestConfig,
    context?: { correlationId?: string; requestId?: string }
  ): Promise<AxiosResponse<T>> {
    const currentState = this.getCircuitState();
    if (currentState === CircuitState.OPEN) {
      throw new Error(`Circuit breaker is OPEN for target ${this.client.defaults.baseURL}`);
    }

    const headers: Record<string, string> = {
      ...(config.headers as Record<string, string>),
    };

    if (context?.correlationId) {
      headers['x-correlation-id'] = context.correlationId;
    }
    if (context?.requestId) {
      headers['x-request-id'] = context.requestId;
    }

    let attempt = 0;
    let lastError: Error | unknown;

    while (attempt <= this.maxRetries) {
      try {
        const response = await this.client.request<T>({
          ...config,
          headers,
        });

        this.recordSuccess();
        return response;
      } catch (error) {
        lastError = error;
        attempt++;

        // If not a safe retry or client error (4xx), do not retry
        if (axios.isAxiosError(error) && error.response && error.response.status < 500) {
          this.recordSuccess(); // 4xx is a valid response from server, not network/server outage
          throw error;
        }

        if (attempt > this.maxRetries) {
          this.recordFailure();
          break;
        }

        // Exponential backoff
        const backoffMs = Math.min(100 * Math.pow(2, attempt), 2000);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
      }
    }

    throw lastError;
  }

  public async get<T = unknown>(
    url: string,
    context?: { correlationId?: string; requestId?: string }
  ): Promise<T> {
    const res = await this.request<ApiResponse<T>>({ method: 'GET', url }, context);
    return res.data?.data !== undefined ? (res.data.data as T) : (res.data as unknown as T);
  }

  public async post<T = unknown, D = unknown>(
    url: string,
    data?: D,
    context?: { correlationId?: string; requestId?: string }
  ): Promise<T> {
    const res = await this.request<ApiResponse<T>>({ method: 'POST', url, data }, context);
    return res.data?.data !== undefined ? (res.data.data as T) : (res.data as unknown as T);
  }
}

export * from './swagger';

