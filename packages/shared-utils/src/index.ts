import * as crypto from 'crypto';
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
  durationMs?: number
): ApiResponse<T> {
  return {
    success: true,
    data,
    meta: {
      requestId,
      timestamp: new Date().toISOString(),
      ...(durationMs !== undefined ? { durationMs } : {}),
    },
  };
}

export function createErrorResponse(
  code: StandardErrorCode | string,
  message: string,
  statusCode: number,
  requestId: string,
  details?: Record<string, unknown> | unknown[] | null,
  path?: string
): ApiErrorResponse {
  return {
    success: false,
    error: {
      code,
      message,
      statusCode,
      requestId,
      details: details ?? null,
      ...(path ? { path } : {}),
      timestamp: new Date().toISOString(),
    },
  };
}
