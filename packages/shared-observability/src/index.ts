import * as client from 'prom-client';

// Global Registry
export const register = new client.Registry();

// Enable default system metrics (CPU, Memory, Event Loop)
client.collectDefaultMetrics({ register, prefix: 'apiguard_' });

// HTTP Request Total Counter
export const httpRequestsTotal = new client.Counter({
  name: 'apiguard_http_requests_total',
  help: 'Total number of HTTP requests processed',
  labelNames: ['service', 'method', 'route', 'status_code'],
  registers: [register],
});

// HTTP Request Duration Histogram (Latency in seconds)
export const httpRequestDurationSeconds = new client.Histogram({
  name: 'apiguard_http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['service', 'method', 'route', 'status_code'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [register],
});

// Rate Limit Violations Counter
export const rateLimitViolationsTotal = new client.Counter({
  name: 'apiguard_rate_limit_violations_total',
  help: 'Total number of requests rejected by rate limiting',
  labelNames: ['service', 'route', 'dimension'],
  registers: [register],
});

// Circuit Breaker State Gauge (0: Closed, 1: Half-Open, 2: Open)
export const circuitBreakerStateGauge = new client.Gauge({
  name: 'apiguard_circuit_breaker_state',
  help: 'Current state of circuit breaker per downstream service (0=CLOSED, 1=HALF_OPEN, 2=OPEN)',
  labelNames: ['service', 'target_service'],
  registers: [register],
});

// ------------------------------------------
// W3C Trace Context Helper
// ------------------------------------------
export interface TraceContext {
  traceId: string;
  spanId: string;
  traceFlags: string;
}

export function parseTraceParent(header?: string): TraceContext | null {
  if (!header) return null;
  const parts = header.trim().split('-');
  if (parts.length < 4) return null;

  return {
    traceId: parts[1],
    spanId: parts[2],
    traceFlags: parts[3],
  };
}

export function createTraceParent(traceId: string, spanId: string, sampled = true): string {
  const flags = sampled ? '01' : '00';
  return `00-${traceId}-${spanId}-${flags}`;
}

export async function getMetrics(): Promise<string> {
  return register.metrics();
}
