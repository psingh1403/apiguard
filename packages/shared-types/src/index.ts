// ==========================================
// APIGuard - Shared Types & Contracts
// ==========================================

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS' | 'HEAD';

// ------------------------------------------
// Standard API Responses & Errors
// ------------------------------------------
export interface ApiResponseMeta {
  requestId: string;
  timestamp: string;
  durationMs?: number;
}

export interface ApiResponse<T = unknown> {
  success: true;
  data: T;
  meta: ApiResponseMeta;
}

export type StandardErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'METHOD_NOT_ALLOWED'
  | 'CONFLICT'
  | 'RATE_LIMIT_EXCEEDED'
  | 'SERVICE_UNAVAILABLE'
  | 'GATEWAY_TIMEOUT'
  | 'INTERNAL_SERVER_ERROR';

export interface ApiErrorDetail {
  code: StandardErrorCode | string;
  message: string;
  statusCode: number;
  requestId: string;
  details?: Record<string, unknown> | unknown[] | null;
  path?: string;
  timestamp?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorDetail;
}

// ------------------------------------------
// User & Auth Context
// ------------------------------------------
export type UserRole = 'admin' | 'user' | 'operator' | 'developer';

export interface UserPayload {
  id: string;
  email: string;
  role: UserRole;
  name?: string;
}

export interface AuthenticatedRequestHeaders {
  'x-user-id'?: string;
  'x-user-email'?: string;
  'x-user-role'?: string;
  'x-request-id': string;
  'x-trace-id'?: string;
}

// ------------------------------------------
// Gateway Dynamic Routing
// ------------------------------------------
export interface RouteConfig {
  id: string;
  pathPattern: string; // e.g. /api/users/*
  targetServiceUrl: string; // e.g. http://localhost:3001
  stripPrefix?: string;
  methods: HttpMethod[];
  authRequired: boolean;
  allowedRoles?: UserRole[];
  rateLimitPolicyId?: string;
  timeoutMs: number;
  retryAttempts: number;
  circuitBreakerEnabled: boolean;
  isActive: boolean;
}

// ------------------------------------------
// Rate Limiting
// ------------------------------------------
export type RateLimitDimension = 'ip' | 'user' | 'apiKey' | 'route';

export interface RateLimitPolicy {
  id: string;
  name: string;
  dimension: RateLimitDimension;
  limit: number; // max requests
  windowSeconds: number; // time window in seconds
  burstLimit?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
  retryAfterSeconds?: number;
}

// ------------------------------------------
// Circuit Breaker
// ------------------------------------------
export type CircuitBreakerState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export interface CircuitBreakerConfig {
  failureThresholdPercentage: number; // e.g. 50%
  minimumRequests: number; // minimum requests before evaluating (e.g. 10)
  openDurationMs: number; // cool off time in OPEN state before trying HALF_OPEN (e.g. 10000ms)
  halfOpenTrialRequests: number; // number of trial requests in HALF_OPEN (e.g. 3)
}

// ------------------------------------------
// API Key & Consumer Plans
// ------------------------------------------
export type ConsumerPlanTier = 'FREE' | 'PRO' | 'ENTERPRISE';

export interface ConsumerPlan {
  tier: ConsumerPlanTier;
  monthlyQuota: number;
  rateLimitPerMinute: number;
}

export interface ApiKeyData {
  id: string;
  name: string;
  keyHash: string;
  keyPrefix: string;
  userId: string;
  plan: ConsumerPlanTier;
  isActive: boolean;
  expiresAt?: string;
  createdAt: string;
}

// ------------------------------------------
// Domain Models (Product, Order)
// ------------------------------------------
export interface ProductDto {
  id: string;
  name: string;
  description: string;
  price: number;
  inventory: number;
  category: string;
  createdAt: string;
  updatedAt: string;
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PAID' | 'SHIPPED' | 'CANCELLED';

export interface OrderItemDto {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderDto {
  id: string;
  userId: string;
  items: OrderItemDto[];
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

// ------------------------------------------
// Service Health
// ------------------------------------------
export interface ServiceHealthStatus {
  service: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  uptimeSeconds: number;
  timestamp: string;
  dependencies?: Record<string, { status: 'up' | 'down'; latencyMs?: number }>;
  version?: string;
}
