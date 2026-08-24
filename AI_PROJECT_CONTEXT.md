# APIGuard — Project Context & System Architecture Guide

> **Note for AI Assistant**: This document serves as the single source of truth regarding the architecture, current implementation status, pending features, and technical conventions of the **APIGuard** repository. Use this context to understand existing patterns, avoid redundant work, and implement pending modules cleanly.

---

## 🏛️ 1. Project Overview & Core Philosophy

**APIGuard** is an enterprise-grade API Gateway & Microservices Platform built with **TypeScript**, **NestJS**, **PostgreSQL**, **Redis**, **RabbitMQ**, **Prometheus**, **Grafana**, and **Loki**, accompanied by a **React 18 + Vite Admin Dashboard** and a standalone **Static Analysis & Quality Gate CLI (`@apiguard/cli`)**.

### Architectural Tenets
1. **Strict Database-per-Service**: Each microservice strictly owns its dedicated PostgreSQL database with scoped database credentials. Direct cross-database queries or foreign keys are **strictly forbidden** and blocked at the PostgreSQL level.
2. **Synchronous Resilient REST**: High-frequency inter-service queries (e.g. validating users or products during checkout) use a circuit-breaker-backed HTTP client (`ResilientHttpClient`).
3. **Asynchronous Event-Driven Saga**: Complex transactions (e.g. Order checkout & inventory reservation) are orchestrated via domain events over RabbitMQ topic exchanges (`apiguard.events`).
4. **Dual Authentication & Zero Raw Secret Persistence**: API Gateway supports both JWT Bearer tokens and SHA-256 hashed API Keys (`X-API-Key: ag_live_...`). Plaintext keys are never stored in the database.
5. **Static Analysis & Security Quality Gates**: Pre-commit hook and CLI engine that scans staged code for TypeScript diagnostics, ESLint errors, Prettier formatting, Semgrep SAST vulnerabilities (SQL injection, `eval`, TLS disable), Gitleaks secret leaks, and vulnerable dependencies before commits can proceed.

---

## 🗺️ 2. High-Level Architecture Diagram

```mermaid
graph TD
    Client[Web / Mobile Clients & React Admin Dashboard :5173] -->|HTTP / JSON| Gateway[API Gateway :3000]

    subgraph "Edge, Security & Platform Layer"
        Gateway -->|Unified Catalog & Swagger UI| SwaggerDoc[/docs & /api/catalog/openapi.json]
        Gateway -->|Sliding Window Rate Limiter| Redis[(Redis :6379)]
    end

    subgraph "Microservices & Isolated Databases"
        Gateway -->|Reverse Proxy / Auth| UserSvc[User Service :3001]
        Gateway -->|Reverse Proxy| ProductSvc[Product Service :3002]
        Gateway -->|Reverse Proxy| OrderSvc[Order Service :3003]
        Gateway -->|Reverse Proxy / Registry| ApiMgmtSvc[API Management Service :3004]

        UserSvc -->|user_svc_user| UserDB[(PostgreSQL: user_db)]
        ProductSvc -->|product_svc_user| ProductDB[(PostgreSQL: product_db)]
        OrderSvc -->|order_svc_user| OrderDB[(PostgreSQL: order_db)]
        ApiMgmtSvc -->|api_mgmt_user| ApiMgmtDB[(PostgreSQL: api_management_db)]
    end

    subgraph "Synchronous Resilient REST"
        OrderSvc -.->|1. Validate User (Circuit Breaker)| UserSvc
        OrderSvc -.->|2. Validate Product & Price| ProductSvc
    end

    subgraph "Asynchronous Event Bus (RabbitMQ)"
        OrderSvc ==>|order.created| RabbitMQ{RabbitMQ Exchange: apiguard.events}
        RabbitMQ ==>|order.created| ProductSvc
        ProductSvc ==>|inventory.reserved / failed| RabbitMQ
        RabbitMQ ==>|inventory.reserved / failed| OrderSvc
    end

    subgraph "Telemetry & Observability"
        Prometheus[Prometheus :9090] -.->|Scrapes /metrics| Gateway
        Prometheus -.->|Scrapes /metrics| UserSvc
        Prometheus -.->|Scrapes /metrics| ProductSvc
        Prometheus -.->|Scrapes /metrics| OrderSvc
        Prometheus -.->|Scrapes /metrics| ApiMgmtSvc
        Grafana[Grafana :3005] --> Prometheus
        Loki[Loki :3100] --> Grafana
    end
```

---

## 📁 3. Monorepo Directory Structure

```text
apiguard/
├── .apiguardrc.yaml                 # Static analysis & Quality Gate thresholds configuration
├── docker-compose.yml               # PostgreSQL, Redis, RabbitMQ, Prometheus, Grafana, Loki, PgWeb, Adminer
├── package.json                     # Monorepo root scripts & dev engines (pnpm, turbo)
├── pnpm-workspace.yaml              # pnpm workspace definition
│
├── apps/
│   ├── admin-dashboard/             # React 18 + Vite Admin Control Panel (:5173)
│   │   ├── src/
│   │   │   ├── api/                 # API Clients (auth, users, account, apis, routes, etc.)
│   │   │   ├── app/                 # Router, RoleRoute guard, AppShell
│   │   │   ├── components/          # Reusable UI (CustomSelect, Modal, CommandPalette, TopHeader, Sidebar)
│   │   │   └── features/            # Feature modules (auth, users, account, apis, routes, rate-limits, etc.)
│   │
│   └── api-gateway/                 # NestJS API Gateway (:3000)
│       └── src/
│           ├── authentication/      # JWT, API Key, and Unified Auth guards
│           ├── authorization/       # Scopes & RBAC evaluators
│           ├── catalog/             # Swagger UI aggregator & /api/catalog/openapi.json
│           ├── proxy/               # Reverse proxy service & gateway controller
│           └── rate-limit/          # Redis sliding-window Lua rate limiter
│
├── services/
│   ├── user-service/                # NestJS Identity & User Management (:3001 | user_db)
│   │   ├── migrations/              # SQL migrations 001 to 005 (auth, account security, admin users)
│   │   └── src/controllers/         # Auth, Account, User, AdminUser, Health controllers
│   │
│   ├── product-service/             # NestJS Catalog & Atomic Inventory (:3002 | product_db)
│   │   ├── migrations/              # SQL migrations 001 to 002 (products, categories, stock)
│   │   ├── src/controllers/         # Product, Category, Inventory controllers
│   │   └── src/events/              # RabbitMQ consumer for order.created (Pessimistic locking reservation)
│   │
│   ├── order-service/               # NestJS Order Processing & Saga (:3003 | order_db)
│   │   ├── migrations/              # SQL migrations 001 to 002 (orders, order items, audit)
│   │   ├── src/controllers/         # Order creation, details, listing
│   │   ├── src/clients/             # Resilient HTTP clients for User & Product verification
│   │   └── src/events/              # Saga publisher & consumer for inventory events
│   │
│   └── api-management-service/      # NestJS Service & API Registry (:3004 | api_management_db)
│       ├── migrations/              # SQL migrations 001 to 002 (services, apis, versions, api_keys)
│       └── src/controllers/         # Service, API, API Version, and API Key controllers
│
├── packages/
│   ├── cli/                         # @apiguard/cli static analysis engine (TypeScript, ESLint, Semgrep, Gitleaks)
│   ├── shared-config/               # Typed environment variable loaders
│   ├── shared-events/               # RabbitMQ publisher/consumer abstractions & event contracts
│   ├── shared-logger/               # Structured JSON Winston logger with Loki integration
│   ├── shared-observability/        # Prometheus metrics interceptor & /metrics exporter
│   ├── shared-types/                # Shared DTOs, entities, enums, finding models
│   └── shared-utils/                # ResilientHttpClient (circuit breaker), crypto utilities, error envelopes
│
└── tests/
    ├── cli/                         # Jest test suite for CLI scanners, quality gate, and config (25 tests)
    └── database-isolation.spec.ts   # Automated physical database isolation test suite
```

---

## ✅ 4. What is ALREADY IMPLEMENTED

### 1. Database-per-Service & Security Isolation
- **Physical PostgreSQL Boundaries**: 4 separate databases (`user_db`, `product_db`, `order_db`, `api_management_db`) with distinct database users.
- **Default Permissions Revoked**: `REVOKE CONNECT ON DATABASE ... FROM PUBLIC` ensures unauthorized cross-database connection attempts fail immediately.
- **Automated Verification**: `pnpm test:isolation` verifies that cross-database connections are rejected by PostgreSQL.

### 2. API Gateway (`apps/api-gateway` - :3000)
- **Reverse Proxy**: Proxies `/api/v1/*` endpoints to downstream microservices using `ResilientHttpClient`.
- **Distributed Sliding-Window Rate Limiting**: Evaluates client IP / API Key / User ID against Redis via atomic Lua scripts; emits `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` headers.
- **Dual Authentication Guards**: Supports both `Authorization: Bearer <jwt>` and `X-API-Key: ag_live_...`.
- **Unified Documentation**: Exposes interactive Swagger UI at `/docs` aggregating OpenAPI specs from all microservices.

### 3. User Service (`services/user-service` - :3001)
- **Authentication Lifecycle**: Registration, Login, Token Refresh (`/auth/refresh`), Logout, Email Verification (`/auth/verify-email`), Forgot Password, Reset Password.
- **Account Security Center (`/account/*`)**:
  - TOTP-based Two-Factor Authentication (2FA secret setup, QR data, backup codes, verify/disable).
  - Session Management (list active sessions, revoke session, revoke all other sessions).
  - Security Activity Audit Log (tracks IP, user-agent, action, timestamp).
  - User Preferences & Notification Settings.
- **Admin User Management (`/admin/users`)**:
  - Paginated user list with search, role filters (`admin`, `operator`, `auditor`, `user`), and status filters (`ACTIVE`, `SUSPENDED`, `LOCKED`, `PENDING_VERIFICATION`).
  - Single-user status updates, role changes, and bulk status modifications.
  - Dedicated audit logging on administrative actions.

### 4. Product Service (`services/product-service` - :3002)
- **Product & Category CRUD**: Full product catalog, pricing, category management.
- **Atomic Inventory Reservation**: Uses PostgreSQL `SELECT FOR UPDATE` pessimistic locking during checkout.
- **RabbitMQ Saga Consumer**: Listens for `order.created` events and automatically dispatches `inventory.reserved` or `inventory.failed`.

### 5. Order Service (`services/order-service` - :3003)
- **Checkout & Order Creation**: Transactional order placement with status auditing (`PENDING`, `CONFIRMED`, `CANCELLED`, `FAILED`).
- **Resilient Pre-Validation**: Validates user identity and product availability/pricing over synchronous HTTP with circuit-breaking and retry logic.
- **Saga Orchestration**: Dispatches `order.created` to RabbitMQ; consumes inventory reservation results to finalize or cancel orders.

### 6. API Management Service (`services/api-management-service` - :3004)
- **Service Registry**: Register, update, and monitor microservices.
- **API Catalog**: API definitions, base paths, and upstream target URLs.
- **API Versioning**: Manages version state machine (`ACTIVE`, `DEPRECATED`, `RETIRED`).
- **API Key Management**: Generates secure keys with prefix `ag_live_...`, saves only SHA-256 hashes (`key_hash`), returns plaintext key strictly once upon creation, supports rotation and instant revocation.

### 7. APIGuard Static Analysis & Quality Gate CLI (`packages/cli`)
- **Commands**:
  - `apiguard init`: Creates `.apiguardrc.yaml` and installs the Git pre-commit hook in `.git/hooks/pre-commit`.
  - `apiguard scan`: Runs static analysis across staged or targeted files.
  - `apiguard gate`: Evaluates findings against configured severity thresholds (CRITICAL, HIGH, MEDIUM).
- **Built-in Scanners**:
  - **TypeScript**: `tsc --noEmit` diagnostic parser.
  - **ESLint**: Linter diagnostic aggregator.
  - **Prettier**: Code style and formatting verifier.
  - **Semgrep SAST**: Detects SQL Injection via string interpolation, dangerous `eval()` / `Function()`, disabled TLS verification (`rejectUnauthorized: false`), prototype pollution, and insecure JWT configurations.
  - **Gitleaks Secrets**: Detects AWS Access Keys, Database URLs with embedded credentials, Private RSA Keys, Slack/GitHub tokens, and Stripe keys.
  - **Dependencies**: `npm/pnpm audit` security vulnerability parser.
- **Git Hook Integration**: Automatically halts `git commit` if quality gate thresholds are violated.

### 8. Admin Dashboard (`apps/admin-dashboard` - :5173)
- **Framework & Styling**: React 18, Vite, TypeScript, Lucide Icons, Dark Mode UI with Glassmorphism and micro-animations.
- **Authentication Flow**: Login, Register, Forgot Password, Reset Password, and Email Verification screens with automated token refresh interceptors.
- **Role-Guarded Navigation**: Protected routes utilizing `RoleRoute` to enforce `admin`, `operator`, and `auditor` permissions.
- **Live Integrated Screens**:
  - **Users Management (`/users`)**: Connected to backend with live search, status filters, user detail drawer, role editor modal, lock/unlock dialogs, and bulk action bar.
  - **Account Security Center (`/account/*`)**: Profile editing, password change, 2FA toggle, active sessions list, activity history, and notification toggles.
  - **API Catalog (`/apis`)**: Connects to `api-management-service` to inspect registered APIs and OpenAPI specifications.

---

## ⏳ 5. What is PENDING FOR IMPLEMENTATION

### A. Admin Dashboard Mock Screens (Need Backend Integration)
The following screens currently use in-memory mock datasets in `apps/admin-dashboard/src/api/`:
1. **Routes Screen (`/routes`)**: [`routes.api.ts`](file:///c:/pushpendra/apiguard/apps/admin-dashboard/src/api/routes.api.ts) operates on mock route data. Needs backend dynamic route endpoints.
2. **Rate Limits Screen (`/rate-limits`)**: [`rateLimits.api.ts`](file:///c:/pushpendra/apiguard/apps/admin-dashboard/src/api/rateLimits.api.ts) uses mock policies. Needs backend persistence and Redis synchronization.
3. **Consumers Screen (`/consumers`)**: [`consumers.api.ts`](file:///c:/pushpendra/apiguard/apps/admin-dashboard/src/api/consumers.api.ts) uses mock consumers. Needs backend consumer entity endpoints.
4. **Analytics & Logs Screens (`/analytics`, `/logs`)**: [`analytics.api.ts`](file:///c:/pushpendra/apiguard/apps/admin-dashboard/src/api/analytics.api.ts) & [`logs.api.ts`](file:///c:/pushpendra/apiguard/apps/admin-dashboard/src/api/logs.api.ts) use static charts and mock request logs. Needs live telemetry queries from Prometheus & Loki.
5. **Observability & Alerts Screens (`/observability`, `/alerts`)**: Uses mock health metrics and alert lists. Needs live health check aggregation.

### B. Dynamic Route Resolution & Invalidation at API Gateway
- **Current State**: [`ProxyService.resolveClient()`](file:///c:/pushpendra/apiguard/apps/api-gateway/src/proxy/proxy.service.ts) has hardcoded path prefix mappings.
- **Pending**:
  1. Store route definitions (path pattern, HTTP method, upstream URL, plugins) in `api_management_db`.
  2. Implement Redis Pub/Sub broadcast in `api-management-service` when routes/keys update.
  3. Subscribe `api-gateway` to invalidate and reload in-memory routing tables dynamically.

### C. External Integrations & Advanced Features
- **Email Service**: Replace console-logged verification and reset tokens in `user-service` with a real SMTP / SendGrid mail provider.
- **Payment Processing**: Add payment authorization & refund steps to the Order Saga.
- **CI/CD Pipeline**: Create `.github/workflows/ci.yml` to automatically run `apiguard gate`, `pnpm test`, and `pnpm test:isolation` on Pull Requests.

---

## 🛠️ 6. Service Ports & Credentials Reference

| Service / Tool | Port | Database / Storage | Allowed User | Password | Role |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **API Gateway** | `3000` | Redis (:6379) | N/A | N/A | Edge reverse proxy, auth, rate limiting, `/docs` |
| **User Service** | `3001` | `user_db` | `user_svc_user` | `user_svc_pass_123` | Identity, JWT auth, 2FA, user management |
| **Product Service** | `3002` | `product_db` | `product_svc_user` | `product_svc_pass_123` | Catalog, inventory reservation |
| **Order Service** | `3003` | `order_db` | `order_svc_user` | `order_svc_pass_123` | Orders, checkout, Saga orchestrator |
| **API Management** | `3004` | `api_management_db` | `api_mgmt_user` | `api_mgmt_pass_123` | Service/API registry, API keys |
| **Admin Dashboard** | `5173` | React 18 / Vite | N/A | N/A | Web management control panel |
| **PostgreSQL** | `5432` | 4 DBs | `postgres` (superuser) | `postgres` | Cluster DB |
| **RabbitMQ** | `5672` (`15672`) | Broker | `guest` | `guest` | Async domain event bus |
| **Prometheus** | `9090` | Time-Series | N/A | N/A | Metrics scraper |
| **Grafana** | `3005` | Dashboard | `admin` | `admin` | Telemetry visualization |
| **Loki** | `3100` | Log Store | N/A | N/A | Centralized log ingestion |
| **PgWeb** | `8081` | Web GUI | Any scoped DB user | DB password | Lightweight DB browser |
| **Adminer** | `8080` | Web GUI | Any scoped DB user | DB password | Full-featured DB tool |

---

## 💻 7. Common Development Commands

```bash
# 1. Start all infrastructure containers
docker compose up -d

# 2. Install workspace dependencies and compile packages
pnpm install
pnpm build

# 3. Run database migrations & seeds for all services
pnpm --filter user-service db:migrate && pnpm --filter user-service db:seed
pnpm --filter product-service db:migrate && pnpm --filter product-service db:seed
pnpm --filter order-service db:migrate && pnpm --filter order-service db:seed
pnpm --filter api-management-service db:migrate && pnpm --filter api-management-service db:seed

# 4. Run automated tests
pnpm test:isolation     # Verifies PostgreSQL physical security isolation
pnpm test               # Runs unit and integration test suites

# 5. Run static analysis & quality gate check manually
node packages/cli/dist/bin.js scan --staged

# 6. Start all applications & microservices in development mode
pnpm dev
```

---

## 🎯 8. Suggested Next Action Roadmap for AI Assistant

When asked to continue development, prioritize these areas in order:
1. **Dynamic Routes & Rate Limit Policies**: Implement backend CRUD in `api-management-service` for routes and rate limits, connect `api-gateway` via Redis cache, and replace mock data in the React dashboard.
2. **Consumers & API Key Management**: Build consumer entity models and wire [`ConsumersScreen`](file:///c:/pushpendra/apiguard/apps/admin-dashboard/src/features/consumers/ConsumersScreen.tsx) to live endpoints.
3. **Live Telemetry & Logs in Dashboard**: Connect [`AnalyticsScreen`](file:///c:/pushpendra/apiguard/apps/admin-dashboard/src/features/analytics/AnalyticsScreen.tsx) and [`LogsScreen`](file:///c:/pushpendra/apiguard/apps/admin-dashboard/src/features/logs/LogsScreen.tsx) to Prometheus and Loki proxy endpoints.
4. **CI/CD Quality Gate**: Set up GitHub Actions workflow enforcing `apiguard gate`.
