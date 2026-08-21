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
export type UserStatus = 'active' | 'suspended' | 'pending' | 'deactivated';
export type UserRoleName = 'admin' | 'operator' | 'developer' | 'user';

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
  status: UserStatus;
  emailVerified: boolean;
  roles: string[];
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

export interface LoginAttemptDto {
  id: string;
  userId?: string | null;
  email: string;
  ipAddress: string;
  success: boolean;
  attemptedAt: string;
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
