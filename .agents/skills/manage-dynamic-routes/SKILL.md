---
name: manage-dynamic-routes
description: Guide for creating, updating, and invalidating dynamic route configurations in APIGuard.
---

# Manage Dynamic Routes Skill

Use this skill to configure routing rules without restarting the API Gateway.

## Route Schema
Every dynamic route contains:
- `path`: URL pattern matching (e.g. `/api/orders/*`).
- `targetUrl`: Upstream service base URL (e.g. `http://order-service:3003`).
- `methods`: Array of allowed HTTP methods (`["GET", "POST"]`).
- `authRequired`: Boolean flag for JWT enforcement.
- `allowedRoles`: Array of allowed roles (`["admin", "user"]`).
- `rateLimitPolicyId`: Reference to rate limit tier.
- `timeoutMs`: Request timeout in milliseconds.
- `retryAttempts`: Number of retries on transient errors.

## Invalidation Flow
1. Admin modifies route via Admin API.
2. Route is saved to PostgreSQL `Route` table.
3. Gateway publishes `ROUTE_UPDATED` event to Redis channel `apiguard:routes:events`.
4. All running Gateway instances invalidate local memory route tree and fetch updated definitions.
