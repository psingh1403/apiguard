// ==========================================
// APIGuard - Shared Types & Contracts
// ==========================================

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS' | 'HEAD';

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
