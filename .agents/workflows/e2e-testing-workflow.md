# End-to-End Testing Workflow

This workflow executes multi-hop integration tests validating the entire APIGuard lifecycle.

## Pipeline Steps

### 1. Build Verification
```bash
pnpm build
```

### 2. Lint and Typecheck
```bash
pnpm lint
pnpm typecheck
```

### 3. Unit Tests
```bash
pnpm test
```

### 4. Integration Test Suites
- **Test Suite 1: Reverse Proxy Routing**
  - Sends `GET /api/products` via Gateway (Port 3000).
  - Asserts response is proxied from `product-service` with `X-Request-Id` attached.
- **Test Suite 2: Rate Limiting Enforcement**
  - Fires 110 rapid requests on a 100 req/min endpoint.
  - Asserts request #101 receives `HTTP 429 Too Many Requests` with `Retry-After` header.
- **Test Suite 3: JWT Authentication & Role-Based Access Control**
  - Sends unauthenticated request to protected endpoint -> asserts `401 Unauthorized`.
  - Authenticates via `user-service`, extracts JWT.
  - Sends request with `Authorization: Bearer <token>` -> asserts `200 OK` and downstream receives `X-User-Id`.
- **Test Suite 4: API Key Quota Validation**
  - Generates API Key.
  - Sends `X-API-Key: <key>` header -> asserts correct consumer plan rate limits applied.
