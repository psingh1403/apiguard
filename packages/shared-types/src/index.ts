// ==========================================
// APIGuard - Shared Types & Contracts
// ==========================================

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS' | 'HEAD' | 'ALL';

// ------------------------------------------
// Standard API Responses & Error Contracts
// ------------------------------------------
export interface ApiResponseMeta {
  requestId: string;
  correlationId?: string;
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
  | 'UNPROCESSABLE_ENTITY'
  | 'RATE_LIMIT_EXCEEDED'
  | 'SERVICE_UNAVAILABLE'
  | 'GATEWAY_TIMEOUT'
  | 'CIRCUIT_BREAKER_OPEN'
  | 'INTERNAL_SERVER_ERROR';

export interface ApiErrorDetail {
  code: StandardErrorCode | string;
  message: string;
  statusCode: number;
  requestId: string;
  correlationId?: string;
  details?: Record<string, unknown> | unknown[] | null;
  path?: string;
  timestamp?: string;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorDetail;
}

// ------------------------------------------
// User Service Contracts (user_db)
// ------------------------------------------
export type UserStatus = 'active' | 'suspended' | 'pending' | 'inactive' | 'locked' | 'deactivated';
export type UserRoleName = 'admin' | 'operator' | 'auditor' | 'user';

export interface UserRoleDto {
  id: string;
  name: UserRoleName | string;
  createdAt: string;
  updatedAt: string;
}

export interface UserDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  status: UserStatus;
  emailVerified: boolean;
  roles: string[];
  requestedRole?: string | null;
  lockedUntil?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserPayload {
  id: string;
  email: string;
  roles: string[];
  name?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
}

export interface RegisterRequestDto {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword?: string;
  phone?: string;
  requestedRole?: string;
  reason?: string;
}

export interface RegisterResponseDto {
  user: UserDto;
  tokens?: AuthTokens;
  status: UserStatus;
  message: string;
  requiresApproval: boolean;
  emailVerificationToken?: string;
}

export interface ForgotPasswordDto {
  email: string;
}

export interface ResetPasswordDto {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export interface AdminUserQueryDto {
  search?: string;
  status?: UserStatus | 'all';
  role?: string | 'all';
  sortBy?: 'createdAt' | 'email' | 'firstName' | 'lastName' | 'status';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface AdminCreateUserDto {
  firstName: string;
  lastName: string;
  email: string;
  password?: string;
  phone?: string;
  roles?: string[];
  status?: UserStatus;
  emailVerified?: boolean;
}

export interface AdminUpdateUserDto {
  firstName?: string;
  lastName?: string;
  phone?: string;
  avatarUrl?: string;
}

export interface AdminUpdateUserStatusDto {
  status: UserStatus;
  reason?: string;
}

export interface AdminUpdateUserRoleDto {
  roles: string[];
  reason?: string;
}

export interface AdminApproveUserDto {
  assignedRole?: string;
  reason?: string;
}

export interface AdminRejectUserDto {
  reason: string;
}

export interface UserStatsDto {
  totalUsers: number;
  activeUsers: number;
  pendingUsers: number;
  lockedUsers: number;
  suspendedUsers: number;
  inactiveUsers: number;
  roleDistribution: Record<string, number>;
}

export interface PaginatedUsersDto {
  items: UserDto[];
  total: number;
  limit: number;
  offset: number;
}

export interface AdminUserDetailDto extends UserDto {
  sessionsCount: number;
  recentLoginAttempts: LoginAttemptDto[];
  recentActivity: UserActivityEventDto[];
}

export interface LoginAttemptDto {
  id: string;
  userId?: string | null;
  email: string;
  ipAddress: string;
  success: boolean;
  attemptedAt: string;
}

export type UserLoginAttemptDto = LoginAttemptDto;

export interface UpdateProfileDto {
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  avatarUrl?: string | null;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface EmailVerificationRequestDto {
  email?: string;
}

export interface EmailVerificationDto {
  token: string;
}

export interface UserSessionDto {
  id: string;
  userId: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  isCurrentSession: boolean;
  expiresAt: string;
  createdAt: string;
  lastActiveAt?: string | null;
}

export interface UserActivityEventDto {
  id: string;
  userId: string;
  eventType: string;
  description: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface NotificationPreferencesDto {
  userId: string;
  securityNewLogin: boolean;
  securityFailedLogin: boolean;
  securityPasswordChanged: boolean;
  securityNewSession: boolean;
  securityAccountSuspended: boolean;
  platformServiceIncidents: boolean;
  platformMaintenance: boolean;
  platformProductUpdates: boolean;
  updatedAt: string;
}

export interface UpdateNotificationPreferencesDto {
  securityNewLogin?: boolean;
  securityFailedLogin?: boolean;
  securityPasswordChanged?: boolean;
  securityNewSession?: boolean;
  securityAccountSuspended?: boolean;
  platformServiceIncidents?: boolean;
  platformMaintenance?: boolean;
  platformProductUpdates?: boolean;
}

export interface UserPreferencesDto {
  userId: string;
  theme: 'light' | 'dark' | 'system';
  language: string;
  timezone: string;
  updatedAt: string;
}

export interface UpdateUserPreferencesDto {
  theme?: 'light' | 'dark' | 'system';
  language?: string;
  timezone?: string;
}

// ------------------------------------------
// Product Service Contracts (product_db)
// ------------------------------------------
export type ProductStatus = 'active' | 'draft' | 'archived' | 'out_of_stock';

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductInventoryDto {
  id: string;
  productId: string;
  availableQty: number;
  reservedQty: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductPriceDto {
  id: string;
  productId: string;
  price: number;
  currency: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  createdAt: string;
}

export interface ProductDto {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  sku: string;
  categoryId: string;
  categoryName?: string;
  price: number;
  currency: string;
  status: ProductStatus;
  inventory?: {
    availableQty: number;
    reservedQty: number;
  };
  createdAt: string;
  updatedAt: string;
}

// ------------------------------------------
// Order Service Contracts (order_db)
// ------------------------------------------
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PAID' | 'SHIPPED' | 'CANCELLED' | 'FAILED';

export interface OrderItemDto {
  id?: string;
  orderId?: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  createdAt?: string;
}

export interface OrderStatusHistoryDto {
  id: string;
  orderId: string;
  oldStatus?: OrderStatus | null;
  newStatus: OrderStatus;
  changedAt: string;
  changedBy: string;
}

export interface OrderDto {
  id: string;
  orderNumber: string;
  userId: string; // Logical reference only (no foreign key to user_db)
  status: OrderStatus;
  totalAmount: number;
  currency: string;
  shippingAddress?: string | null;
  items: OrderItemDto[];
  statusHistory?: OrderStatusHistoryDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderRequest {
  items: Array<{
    productId: string;
    quantity: number;
  }>;
  shippingAddress?: string;
}

// ------------------------------------------
// API Management & Platform Foundation (api_management_db)
// ------------------------------------------
export type ServiceStatus = 'UP' | 'DOWN' | 'DEGRADED' | 'UNKNOWN';

export interface ServiceDefinitionDto {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  host: string;
  port: number;
  protocol: 'http' | 'https';
  baseUrl: string;
  version: string;
  environment: string;
  status: ServiceStatus;
  healthCheckUrl: string;
  metricsUrl?: string | null;
  openApiUrl?: string | null;
  registeredAt: string;
  updatedAt: string;
}

export interface CreateServiceDto {
  name: string;
  slug?: string;
  description?: string;
  host: string;
  port: number;
  protocol?: 'http' | 'https';
  baseUrl?: string;
  version?: string;
  environment?: string;
  healthCheckUrl?: string;
  metricsUrl?: string;
  openApiUrl?: string;
}

export interface UpdateServiceDto {
  name?: string;
  description?: string;
  host?: string;
  port?: number;
  protocol?: 'http' | 'https';
  baseUrl?: string;
  version?: string;
  environment?: string;
  status?: ServiceStatus;
  healthCheckUrl?: string;
  metricsUrl?: string;
  openApiUrl?: string;
}

export type ApiStatus = 'DRAFT' | 'ACTIVE' | 'DEPRECATED' | 'DISABLED';

export interface ApiDefinitionDto {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  serviceId: string;
  serviceName?: string;
  basePath: string;
  upstreamUrl: string;
  version: string;
  status: ApiStatus;
  authenticationRequired: boolean;
  rateLimitEnabled: boolean;
  rateLimitPolicyId?: string | null;
  openApiUrl?: string | null;
  healthCheckUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateApiDto {
  name: string;
  slug?: string;
  description?: string;
  serviceId: string;
  basePath: string;
  upstreamUrl: string;
  version?: string;
  status?: ApiStatus;
  authenticationRequired?: boolean;
  rateLimitEnabled?: boolean;
  rateLimitPolicyId?: string;
  openApiUrl?: string;
  healthCheckUrl?: string;
}

export interface UpdateApiDto {
  name?: string;
  description?: string;
  serviceId?: string;
  basePath?: string;
  upstreamUrl?: string;
  version?: string;
  status?: ApiStatus;
  authenticationRequired?: boolean;
  rateLimitEnabled?: boolean;
  rateLimitPolicyId?: string;
  openApiUrl?: string;
  healthCheckUrl?: string;
}

export type ApiVersionStatus = 'DRAFT' | 'ACTIVE' | 'DEPRECATED' | 'SUNSET';

export interface ApiVersionDto {
  id: string;
  apiId: string;
  version: string;
  status: ApiVersionStatus;
  releaseDate?: string | null;
  deprecatedAt?: string | null;
  sunsetDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateApiVersionDto {
  version: string;
  status?: ApiVersionStatus;
  releaseDate?: string;
  deprecatedAt?: string;
  sunsetDate?: string;
}

export interface UpdateApiVersionDto {
  status?: ApiVersionStatus;
  releaseDate?: string;
  deprecatedAt?: string;
  sunsetDate?: string;
}

export type ApiKeyStatus = 'ACTIVE' | 'REVOKED' | 'EXPIRED';
export type ApiKeyScope =
  | 'users:read'
  | 'users:write'
  | 'products:read'
  | 'products:write'
  | 'orders:read'
  | 'orders:write'
  | 'apis:read'
  | 'apis:write'
  | 'services:read'
  | 'services:write'
  | 'admin:*';

export interface ApiKeyDto {
  id: string;
  name: string;
  prefix: string;
  userId?: string | null;
  status: ApiKeyStatus;
  scopes: string[];
  expiresAt?: string | null;
  lastUsedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  revokedAt?: string | null;
}

export interface ApiKeyWithSecretDto extends ApiKeyDto {
  rawKey: string; // ONLY RETURNED ONCE AT CREATION TIME
}

export interface CreateApiKeyDto {
  name: string;
  userId?: string;
  scopes?: string[];
  expiresInDays?: number;
}

export interface RotateApiKeyDto {
  expiresInDays?: number;
}

export interface ApiPolicyDto {
  id: string;
  name: string;
  type: string;
  config: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

// ------------------------------------------
// Health & Readiness Probes
// ------------------------------------------
export interface DependencyHealthDto {
  status: 'UP' | 'DOWN' | 'DEGRADED';
  latencyMs?: number;
  message?: string;
}

export interface DetailedHealthDto {
  status: 'UP' | 'DOWN' | 'DEGRADED';
  service: string;
  version?: string;
  environment?: string;
  uptime: number;
  timestamp: string;
  dependencies: Record<string, DependencyHealthDto>;
}

// ------------------------------------------
// RBAC & Permissions
// ------------------------------------------
export type Permission =
  | 'api:read'
  | 'api:create'
  | 'api:update'
  | 'api:delete'
  | 'service:read'
  | 'service:create'
  | 'service:update'
  | 'service:delete'
  | 'api-key:read'
  | 'api-key:create'
  | 'api-key:revoke'
  | 'api-key:rotate'
  | 'user:read'
  | 'user:update'
  | 'audit:read'
  | 'analytics:read';

export interface RbacRoleDto {
  name: UserRoleName | string;
  description: string;
  permissions: Permission[];
}

// ------------------------------------------
// RabbitMQ Asynchronous Events Contracts
// ------------------------------------------
export interface BaseDomainEvent<T = unknown> {
  eventId: string;
  eventType: string;
  timestamp: string;
  correlationId: string;
  payload: T;
}

export interface UserCreatedEventPayload {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
}

export interface OrderCreatedEventPayload {
  orderId: string;
  orderNumber: string;
  userId: string;
  items: Array<{
    productId: string;
    productName: string;
    quantity: number;
    unitPrice: number;
  }>;
  totalAmount: number;
  currency: string;
}

export interface InventoryReservedEventPayload {
  orderId: string;
  reservationSuccess: true;
  reservedItems: Array<{
    productId: string;
    quantity: number;
  }>;
}

export interface InventoryReservationFailedEventPayload {
  orderId: string;
  reservationSuccess: false;
  reason: string;
  failedItems: Array<{
    productId: string;
    requestedQty: number;
    availableQty: number;
  }>;
}

export interface OrderConfirmedEventPayload {
  orderId: string;
  orderNumber: string;
  userId: string;
  confirmedAt: string;
}

export interface OrderCancelledEventPayload {
  orderId: string;
  orderNumber: string;
  userId: string;
  reason: string;
  cancelledAt: string;
}

// ------------------------------------------
// Gateway & Infrastructure Types
// ------------------------------------------
export interface AuthenticatedRequestHeaders {
  'x-user-id'?: string;
  'x-user-email'?: string;
  'x-user-roles'?: string;
  'x-api-key-id'?: string;
  'x-scopes'?: string;
  'x-auth-type'?: 'jwt' | 'api-key';
  'x-request-id': string;
  'x-correlation-id': string;
  'x-trace-id'?: string;
}

export type RateLimitDimension = 'ip' | 'user' | 'apiKey' | 'route';

export interface RateLimitPolicy {
  id: string;
  name: string;
  dimension: RateLimitDimension;
  limit: number;
  windowSeconds: number;
  burstLimit?: number;
}

export interface ServiceHealthStatus {
  service: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  uptimeSeconds: number;
  timestamp: string;
  dependencies?: Record<string, { status: 'up' | 'down'; latencyMs?: number }>;
  version?: string;
}

// ------------------------------------------
// Ingress Route Management Contracts
// ------------------------------------------
export type AuthPolicyType = 'JWT' | 'API_KEY' | 'NONE';

export interface RoutePluginConfig {
  id: string;
  name: string;
  enabled: boolean;
  config?: Record<string, unknown>;
}

export interface RouteDto {
  id: string;
  name: string;
  path: string;
  method: HttpMethod;
  serviceId: string;
  serviceName?: string;
  targetUrl: string;
  authType: AuthPolicyType;
  rateLimitPolicyId?: string | null;
  rateLimitPolicyName?: string | null;
  rateLimitFormatted?: string | null;
  timeoutMs: number;
  retryCount: number;
  corsEnabled: boolean;
  enabled: boolean;
  plugins: RoutePluginConfig[];
  requestsCount24h?: number;
  avgLatencyMs?: number;
  errorRatePercent?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRouteDto {
  name: string;
  path: string;
  method: HttpMethod;
  serviceId: string;
  targetUrl: string;
  authType?: AuthPolicyType;
  rateLimitPolicyId?: string;
  timeoutMs?: number;
  retryCount?: number;
  corsEnabled?: boolean;
  enabled?: boolean;
  plugins?: RoutePluginConfig[];
}

export interface UpdateRouteDto {
  name?: string;
  path?: string;
  method?: HttpMethod;
  serviceId?: string;
  targetUrl?: string;
  authType?: AuthPolicyType;
  rateLimitPolicyId?: string | null;
  timeoutMs?: number;
  retryCount?: number;
  corsEnabled?: boolean;
  enabled?: boolean;
  plugins?: RoutePluginConfig[];
}

export interface PaginatedRoutesDto {
  items: RouteDto[];
  total: number;
  page: number;
  limit: number;
}

// ------------------------------------------
// Rate Limit Policy Contracts
// ------------------------------------------
export type RateLimitScope = 'IP' | 'API_KEY' | 'USER' | 'ROUTE' | 'GLOBAL';
export type RateLimitWindow = 'SECOND' | 'MINUTE' | 'HOUR' | 'DAY';
export type RateLimitAction = 'BLOCK' | 'THROTTLE' | 'LOG_ONLY';

export interface RateLimitPolicyDto {
  id: string;
  name: string;
  description?: string | null;
  scope: RateLimitScope;
  limit: number;
  window: RateLimitWindow;
  windowSeconds: number;
  burstLimit: number;
  action: RateLimitAction;
  statusCode: number;
  errorMessage?: string | null;
  enabled: boolean;
  evaluatedRequests24h?: number;
  blockedRequests24h?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRateLimitPolicyDto {
  name: string;
  description?: string;
  scope?: RateLimitScope;
  limit: number;
  window?: RateLimitWindow;
  windowSeconds?: number;
  burstLimit?: number;
  action?: RateLimitAction;
  statusCode?: number;
  errorMessage?: string;
  enabled?: boolean;
}

export interface UpdateRateLimitPolicyDto {
  name?: string;
  description?: string;
  scope?: RateLimitScope;
  limit?: number;
  window?: RateLimitWindow;
  windowSeconds?: number;
  burstLimit?: number;
  action?: RateLimitAction;
  statusCode?: number;
  errorMessage?: string;
  enabled?: boolean;
}

export interface RateLimitViolationDto {
  id: string;
  timestamp: string;
  clientIdentifier: string;
  dimension: string;
  route: string;
  limit: number;
  attemptedRequests: number;
  actionTaken: string;
}

// ------------------------------------------
// Consumer & API Key Management Contracts
// ------------------------------------------
export type ConsumerTier = 'FREE' | 'COMMUNITY' | 'STARTER' | 'PRO' | 'ENTERPRISE' | 'CUSTOM';
export type ConsumerStatus = 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';

export interface ConsumerDto {
  id: string;
  name: string;
  slug: string;
  tier: ConsumerTier;
  email?: string | null;
  description?: string | null;
  status: ConsumerStatus;
  rateLimitPolicyId?: string | null;
  rateLimitPolicyName?: string | null;
  apiKeys?: ApiKeyDto[];
  requestsCount24h?: number;
  errorRatePercent?: number;
  lastRequestAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateConsumerDto {
  name: string;
  email?: string;
  tier?: ConsumerTier;
  description?: string;
  rateLimitPolicyId?: string;
  keyName?: string;
  keyScopes?: string[];
  keyExpiresInDays?: number;
}

export interface UpdateConsumerDto {
  name?: string;
  email?: string;
  tier?: ConsumerTier;
  description?: string;
  status?: ConsumerStatus;
  rateLimitPolicyId?: string | null;
}

export interface ConsumerWithGeneratedKeyDto {
  consumer: ConsumerDto;
  generatedKey: ApiKeyWithSecretDto;
}

// ------------------------------------------
// Analytics & Prometheus Contracts
// ------------------------------------------
export interface KpiCardData {
  value: string | number;
  changePercent: number;
  isPositive: boolean;
  formattedChange: string;
}

export interface AnalyticsSummaryDto {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  errorRate: number;
  averageLatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  requestsPerSecond: number;
  kpis: {
    totalRequests: KpiCardData;
    errorRate: KpiCardData;
    avgLatency: KpiCardData;
    activeConsumers: KpiCardData;
  };
  trafficSeries: Array<{
    time: string;
    total: number;
    success: number;
    clientErrors: number;
    serverErrors: number;
    latency: number;
  }>;
  statusDistribution: Array<{
    name: string;
    value: number;
    percentage: number;
    color: string;
  }>;
  latencyBreakdown: Array<{
    time: string;
    p50: number;
    p95: number;
    p99: number;
  }>;
  topRoutes: Array<{
    path: string;
    method: string;
    requests: number;
    errorRate: number;
    avgLatencyMs: number;
  }>;
}

export interface AnalyticsFilterParams {
  timeRange?: '1h' | '6h' | '24h' | '7d' | '30d';
  serviceId?: string;
  route?: string;
  from?: string;
  to?: string;
  interval?: string;
}

// ------------------------------------------
// Centralized Logs (Loki) Contracts
// ------------------------------------------
export interface RequestLogDto {
  id: string;
  timestamp: string;
  method: HttpMethod;
  path: string;
  statusCode: number;
  latencyMs: number;
  clientIp: string;
  serviceId: string;
  serviceName: string;
  consumerName?: string;
  apiKeyPrefix?: string;
  userAgent?: string;
  traceId: string;
  requestId: string;
  errorMessage?: string;
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  requestHeaders?: Record<string, string>;
  responseHeaders?: Record<string, string>;
}

export interface LogFilterParams {
  search?: string;
  method?: string;
  statusCode?: string;
  serviceId?: string;
  level?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedLogsDto {
  logs: RequestLogDto[];
  total: number;
  page: number;
  limit: number;
  nextCursor?: string;
}

// ------------------------------------------
// Observability & Service Health Contracts
// ------------------------------------------
export interface ServiceNodeHealth {
  id: string;
  name: string;
  type: 'GATEWAY' | 'SERVICE' | 'DATABASE' | 'CACHE' | 'BROKER' | 'OBSERVABILITY';
  status: 'HEALTHY' | 'DEGRADED' | 'DOWN';
  url?: string;
  port?: number;
  latencyMs: number;
  uptimePercent: number;
  version: string;
  lastCheckedAt: string;
  metrics: {
    cpuPercent: number;
    memoryMb: number;
    rps: number;
    activeConnections: number;
  };
  details?: Record<string, unknown>;
}

export interface ObservabilityTelemetryDto {
  systemStatus: 'HEALTHY' | 'DEGRADED' | 'DOWN';
  lastRefreshedAt: string;
  services: ServiceNodeHealth[];
  infrastructure: {
    postgres: { status: 'HEALTHY' | 'DEGRADED' | 'DOWN'; connections: number; latencyMs: number };
    redis: { status: 'HEALTHY' | 'DEGRADED' | 'DOWN'; memoryUsedMb: number; keysCount: number; latencyMs: number };
    rabbitmq: { status: 'HEALTHY' | 'DEGRADED' | 'DOWN'; queuesCount: number; messagesReady: number; latencyMs: number };
    prometheus: { status: 'HEALTHY' | 'DEGRADED' | 'DOWN'; scrapesCount: number; latencyMs: number };
    loki: { status: 'HEALTHY' | 'DEGRADED' | 'DOWN'; activeStreams: number; latencyMs: number };
  };
  overallKpis: {
    uptimeAvg: number;
    totalRps: number;
    avgClusterLatencyMs: number;
    openCircuitBreakers: number;
  };
}

// ------------------------------------------
// Alert Rules & Incidents Contracts
// ------------------------------------------
export type AlertSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
export type AlertStatus = 'FIRING' | 'ACKNOWLEDGED' | 'RESOLVED';
export type AlertOperator = '>' | '>=' | '<' | '<=' | '==' | '!=';

export interface AlertRuleDto {
  id: string;
  name: string;
  metric: string;
  operator: AlertOperator;
  threshold: number;
  unit: string;
  evaluationPeriod: string;
  severity: AlertSeverity;
  serviceId: string;
  notificationChannels: string[];
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAlertRuleFormData {
  name: string;
  metric: string;
  operator: AlertOperator;
  threshold: number;
  unit?: string;
  evaluationPeriod: string;
  severity: AlertSeverity;
  serviceId: string;
  notificationChannels: string[];
  enabled: boolean;
}

export interface AlertIncidentDto {
  id: string;
  ruleId: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  service: string;
  status: AlertStatus;
  firedAt: string;
  acknowledgedAt?: string | null;
  acknowledgedBy?: string | null;
  resolvedAt?: string | null;
  metadata?: Record<string, unknown>;
}

export interface AlertsResponseDto {
  rules: AlertRuleDto[];
  incidents: AlertIncidentDto[];
}

// ------------------------------------------
// Platform Settings Contracts
// ------------------------------------------
export interface GeneralSettingsDto {
  instanceName: string;
  environment: 'development' | 'staging' | 'production';
  clusterRegion: string;
  adminEmail: string;
  maintenanceMode: boolean;
}

export interface GatewaySettingsDto {
  port: number;
  host: string;
  defaultTimeoutMs: number;
  maxRetries: number;
  enableHttp2: boolean;
  enableGzip: boolean;
  enableWebSockets: boolean;
}

export interface AuthSettingsDto {
  jwtExpiration: string;
  jwtRefreshExpiration: string;
  apiKeyHeaderName: string;
  allowAnonymousAccess: boolean;
  enforce2FAForAdmins: boolean;
}

export interface RateLimitSettingsDto {
  globalLimitPerMin: number;
  burstMultiplier: number;
  blockDurationSeconds: number;
  failOpenOnRedisError: boolean;
}

export interface LoggingTracingSettingsDto {
  logLevel: 'debug' | 'info' | 'warn' | 'error';
  enableLokiStream: boolean;
  enableTraceContext: boolean;
  sampleRatePercent: number;
}

export interface CorsSettingsDto {
  allowedOrigins: string[];
  allowedMethods: string[];
  allowedHeaders: string[];
  maxAgeSeconds: number;
}

export interface NotificationSettingsDto {
  emailAlertsEnabled: boolean;
  slackWebhookUrl: string;
  pagerDutyApiKey: string;
  incidentAutoResolveMinutes: number;
}

export interface PlatformSettingsDto {
  general: GeneralSettingsDto;
  gateway: GatewaySettingsDto;
  auth: AuthSettingsDto;
  rateLimit: RateLimitSettingsDto;
  logging: LoggingTracingSettingsDto;
  cors: CorsSettingsDto;
  notification: NotificationSettingsDto;
}

// ------------------------------------------
// Administrative Audit Log Contracts
// ------------------------------------------
export interface AdminAuditLogDto {
  id: string;
  actorUserId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  details?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
}

export interface PaginatedAuditLogsDto {
  items: AdminAuditLogDto[];
  total: number;
  page: number;
  limit: number;
}

// ------------------------------------------
// Dashboard Overview Aggregated Contract
// ------------------------------------------
export interface DashboardOverviewDto {
  kpis: Record<string, KpiCardData>;
  trafficData: Array<{ time: string; total: number; success: number; clientErrors: number; serverErrors: number; latency: number }>;
  statusDistribution: Array<{ name: string; value: number; percentage: number; color: string }>;
  latencyBreakdown: Array<{ time: string; p50: number; p95: number; p99: number }>;
  topRoutes: RouteDto[];
  servicesSummary: ServiceDefinitionDto[];
  recentAlerts: AlertIncidentDto[];
}

// ------------------------------------------
// OpenAPI Schema Diffing & Catalog Contracts
// ------------------------------------------
export interface ApiSchemaDiffDetail {
  removedEndpoints: string[];
  addedEndpoints: string[];
  removedMethods: string[];
  addedMethods: string[];
  modifiedSchemas: string[];
  breakingParameterChanges: string[];
}

export interface ApiSchemaDiffResult {
  isCompatible: boolean;
  breakingChangesCount: number;
  nonBreakingChangesCount: number;
  breakingChanges: string[];
  nonBreakingChanges: string[];
  details: ApiSchemaDiffDetail;
  comparedAt: string;
}

export interface CompareSchemasDto {
  sourceSchema: any;
  targetSchema: any;
}

export interface ApiEndpointSummary {
  path: string;
  method: HttpMethod;
  summary?: string;
  description?: string;
  operationId?: string;
  tags?: string[];
  parametersCount?: number;
  hasRequestBody?: boolean;
  security?: string[];
}

