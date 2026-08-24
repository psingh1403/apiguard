# 🛡️ APIGuard — Enterprise API Gateway & Microservices Platform

[![CI/CD Pipeline](https://github.com/pushpendrasingh/apiguard/actions/workflows/ci.yml/badge.svg)](https://github.com/pushpendrasingh/apiguard/actions/workflows/ci.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg?logo=typescript)](https://www.typescriptlang.org/)
[![NestJS](https://img.shields.io/badge/NestJS-11.0-ea2845.svg?logo=nestjs)](https://nestjs.com/)
[![React](https://img.shields.io/badge/React-18-61dafb.svg?logo=react)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-8.2-646cff.svg?logo=vite)](https://vitejs.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791.svg?logo=postgresql)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-7-dc382d.svg?logo=redis)](https://redis.io/)
[![RabbitMQ](https://img.shields.io/badge/RabbitMQ-3-ff6600.svg?logo=rabbitmq)](https://www.rabbitmq.com/)
[![Prometheus](https://img.shields.io/badge/Prometheus-Monitoring-e6522c.svg?logo=prometheus)](https://prometheus.io/)
[![Grafana](https://img.shields.io/badge/Grafana-Telemetry-f46800.svg?logo=grafana)](https://grafana.com/)
[![Loki](https://img.shields.io/badge/Loki-Logging-f5a623.svg?logo=grafana)](https://grafana.com/oss/loki/)

> **APIGuard** is an enterprise-grade, poly-repo-ready API Gateway and distributed microservices ecosystem. It features strict physical database-per-service isolation, dynamic reverse proxying with longest-prefix routing, atomic Redis sliding-window rate limiting, dual JWT & SHA-256 API key cryptography, an asynchronous event-driven Saga orchestrator, a multi-provider transactional email engine, a glassmorphic React 18 Admin Dashboard, an automated Static Analysis & SAST Quality Gate CLI (`@apiguard/cli`), and a multi-stage GitHub Actions CI/CD pipeline.

---

## 🏛️ System Architecture

```mermaid
graph TD
    Client[Web / Mobile Clients & React Admin Dashboard :5173] -->|HTTP / JSON| Gateway[API Gateway :3000]

    subgraph "Edge, Security & Platform Layer"
        Gateway -->|Unified Catalog & Swagger UI| SwaggerDoc[/docs & /api/catalog/openapi.json]
        Gateway -->|Atomic Sliding Window Lua Rate Limiter| Redis[(Redis :6379)]
        Gateway -.->|Pub/Sub Route Sync: apiguard:events:routes| Redis
    end

    subgraph "Microservices & Isolated Databases"
        Gateway -->|Reverse Proxy / Dynamic Router| UserSvc[User Service :3001]
        Gateway -->|Reverse Proxy / Dynamic Router| ProductSvc[Product Service :3002]
        Gateway -->|Reverse Proxy / Dynamic Router| OrderSvc[Order Service :3003]
        Gateway -->|Reverse Proxy / Dynamic Router| ApiMgmtSvc[API Management Service :3004]

        UserSvc -->|user_svc_user| UserDB[(PostgreSQL: user_db)]
        ProductSvc -->|product_svc_user| ProductDB[(PostgreSQL: product_db)]
        OrderSvc -->|order_svc_user| OrderDB[(PostgreSQL: order_db)]
        ApiMgmtSvc -->|api_mgmt_user| ApiMgmtDB[(PostgreSQL: api_management_db)]
    end

    subgraph "Synchronous Resilient REST"
        OrderSvc -.->|1. Validate User (Circuit Breaker & Retries)| UserSvc
        OrderSvc -.->|2. Validate Product & Price Snapshot| ProductSvc
    end

    subgraph "Asynchronous Event Bus (RabbitMQ Saga)"
        OrderSvc ==>|order.created| RabbitMQ{RabbitMQ Exchange: apiguard.events}
        RabbitMQ ==>|order.created| ProductSvc
        ProductSvc ==>|inventory.reserved / failed (Pessimistic Locks)| RabbitMQ
        RabbitMQ ==>|inventory.reserved / failed| OrderSvc
        OrderSvc ==>|order.confirmed / cancelled| RabbitMQ
    end

    subgraph "Transactional Notification Engine"
        UserSvc -->|SMTP Pool / SendGrid v3 API / Console Fallback| MailProvider[Transactional Email Delivery Engine]
        MailProvider --> UserInbox[User Email Inbox]
    end

    subgraph "Observability & Telemetry Stack"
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

## 🌟 Key Platform Features

### 1. 🌐 API Gateway & Edge Control Plane (`apps/api-gateway` - Port `:3000`)
* **Dynamic Longest-Prefix Reverse Proxy**: In-memory route table dynamically hot-reloaded from `api-management-service` with Redis Pub/Sub (`apiguard:events:routes`) invalidation.
* **Distributed Sliding-Window Rate Limiting**: Redis Lua-backed atomic multi-counter sliding window with RFC-compliant headers (`X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`) and fail-open resilience.
* **Dual Ingress Authentication**: Seamlessly authenticates JWT Bearer tokens and SHA-256 hashed API Keys (`X-API-Key: ag_live_...`).
* **Interactive OpenAPI Catalog Aggregator**: Serves Swagger UI at `/docs` aggregating schemas from all downstream microservices.

### 2. 👥 User & Identity Management (`services/user-service` - Port `:3001` | `user_db`)
* **Authentication Lifecycle**: Bcrypt password hashing, JWT login, token rotation (`/auth/refresh`), logout, account lockouts (5 failed attempts / 15m lockout), and password recovery.
* **Account Security Center**: TOTP-based 2FA (QR provisioning, backup recovery codes), active session management with single/bulk session termination, and audit log tracking.
* **Production Transactional Email Delivery**: Multi-provider email engine supporting **SMTP** (Amazon SES, Mailgun, Postmark) and **SendGrid v3 REST API**, delivering branded responsive dark-mode HTML templates for Verification, Password Recovery, Account Approval, and Security Alerts.
* **Admin User Governance**: Paginated user table with search, role modification (`admin`, `operator`, `auditor`, `user`), status transitions (`active`, `pending`, `suspended`, `locked`), and account unlock dialogs.

### 3. 📦 Product & Atomic Inventory Management (`services/product-service` - Port `:3002` | `product_db`)
* **Catalog & Categories CRUD**: Product listings, dynamic category taxonomy, stock alerts, and status toggles.
* **Atomic Inventory Reservation**: PostgreSQL `SELECT FOR UPDATE` row-level pessimistic locking during order checkout to prevent race conditions and overselling.
* **RabbitMQ Saga Consumer**: Subscribes to `order.created` events and dispatches `inventory.reserved` or `inventory.failed`.

### 4. 🛒 Order Processing & Saga Orchestrator (`services/order-service` - Port `:3003` | `order_db`)
* **Transactional Checkout**: Order placement with immutable pricing snapshots, shipping details, and audit history.
* **Resilient REST Client**: Synchronously pre-validates user accounts (`user-service`) and product pricing (`product-service`) over HTTP with circuit-breaking and retry logic.
* **Asynchronous Saga Orchestration**: Dispatches `order.created` to RabbitMQ, listens for inventory reservation outcomes, and transitions order status (`PENDING` ➔ `CONFIRMED` or `CANCELLED`).

### 5. 🎛️ API Management Control Plane (`services/api-management-service` - Port `:3004` | `api_management_db`)
* **Dynamic Route Table**: Ingress route CRUD with upstream URL rewriting, timeout policies, and live Redis Pub/Sub cache invalidation.
* **Multi-Dimensional Rate Limit Policies**: Rules configured across `IP`, `API_KEY`, `USER`, `ROUTE`, and `GLOBAL` dimensions with instant toggle switches.
* **Consumers & API Key Cryptography**: Application registry, single-view secret modal, SHA-256 key hashing, key rotation, and revocation.
* **OpenAPI Schema Diff Engine**: Automated semantic schema comparison with breaking vs non-breaking classification.
* **Incident Alerts & Triage**: Prometheus Alertmanager rules manager with interactive **Acknowledge** and **Resolve** state transitions.
* **Platform Settings Control Plane**: Persistent 7-tab configuration center with live persistence and audit logging.

### 6. 💻 Static Analysis & Security CLI (`packages/cli` - `@apiguard/cli`)
* **Interactive CLI Commands**: `apiguard init`, `apiguard scan`, and `apiguard gate`.
* **6 Built-in Multi-Engine Scanners**:
  1. **TypeScript**: `tsc --noEmit` diagnostic parser.
  2. **ESLint**: Linter diagnostic aggregator.
  3. **Prettier**: Code style and formatting verifier.
  4. **Semgrep SAST**: Detects SQL Injection via string interpolation, dangerous `eval()` / `Function()`, disabled TLS verification (`rejectUnauthorized: false`), prototype pollution, and insecure JWT configurations.
  5. **Gitleaks Secrets**: Detects AWS Access Keys, Database URLs with credentials, Private RSA Keys, Slack/GitHub tokens, and Stripe keys.
  6. **Dependencies**: `npm/pnpm audit` security vulnerability parser.
* **Git Pre-Commit Hook**: Halts commits if quality gate thresholds (CRITICAL, HIGH, MEDIUM) are exceeded.

### 7. 🖥️ React 18 + Vite Admin Dashboard (`apps/admin-dashboard` - Port `:5173`)
* **Modern UI & Aesthetic**: Dark mode theme, glassmorphism cards, micro-animations, and responsive tables.
* **11 Core Management Modules**:
  * `/` — **Overview Dashboard**: System health KPIs, active service cards, 24h traffic graph.
  * `/users` — **Admin User Management**: Paginated user table, search/filter, detail drawer, role editor.
  * `/account` — **Account Security Center**: Profile, password update, TOTP 2FA, active sessions, audit log.
  * `/services` — **Backend Microservices**: Dynamic service cards, registration modal, live health probes.
  * `/apis` — **API Catalog & Schema Diff**: OpenAPI documentation viewer, interactive schema diff tester.
  * `/routes` — **API Gateway Routes**: Dynamic route table, HTTP test probe, service filters, pagination dropdown.
  * `/rate-limits` — **Distributed Rate Limiting**: 4 scorecards, policy table, active power toggle, violation feed.
  * `/consumers` — **Consumers & API Keys**: Consumer table, single-view secret modal, key rotation, IP allowlist.
  * `/analytics` — **API Traffic Analytics**: Volume & latency charts, status code breakdown, 10s auto-refresh.
  * `/logs` — **Request Logs Explorer**: Live log stream, trace waterfall breakdown, W3C trace IDs, copy tools.
  * `/security` — **Security Command Center**: API keys tab, 15-point RBAC matrix, threat & incident log.
  * `/observability` — **Observability & System Health**: Core 4 gauges (Gateway, Redis, Postgres, Kafka), CPU/memory/loop charts.
  * `/alerts` — **Incident Alerts & Rules**: Incident stream with one-click Ack & Resolve, Prometheus rules matrix.
  * `/settings` — **Gateway Settings**: 7-tab configuration editor with live persistence and audit logging.

### 8. 🚀 CI/CD GitHub Actions Pipeline ([`.github/workflows/ci.yml`](.github/workflows/ci.yml))
* **`quality-gate`**: TypeCheck, ESLint, Prettier, and `@apiguard/cli gate --staged=false`.
* **`unit-tests`**: Runs monorepo Jest test suites across all packages and services.
* **`database-isolation`**: Tests physical database isolation against a live `postgres:16` service container.
* **`build-verification`**: Verifies compilation across all 4 microservices, API Gateway, and the Admin Dashboard.

---

## 🗄️ Physical Database-per-Service Isolation

APIGuard enforces strict physical database boundaries at the PostgreSQL level:

| Service | Database Name | Scoped User | Password | Allowed Access | Cross-Database Connection |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **User Service** | `user_db` | `user_svc_user` | `user_svc_pass_123` | `user_db` only | **BLOCKED & DENIED** |
| **Product Service** | `product_db` | `product_svc_user` | `product_svc_pass_123` | `product_db` only | **BLOCKED & DENIED** |
| **Order Service** | `order_db` | `order_svc_user` | `order_svc_pass_123` | `order_db` only | **BLOCKED & DENIED** |
| **API Management** | `api_management_db` | `api_mgmt_user` | `api_mgmt_pass_123` | `api_management_db` only | **BLOCKED & DENIED** |
| **Superuser / Admin** | `postgres` | `postgres` | `postgres` | Cluster DB maintenance | Admin tools only |

> **PostgreSQL Isolation Enforcement**: Default `PUBLIC` database connection permissions are revoked (`REVOKE CONNECT ON DATABASE ... FROM PUBLIC`). Any cross-database query is immediately rejected by PostgreSQL with `FATAL: permission denied`. Verified automatically via `pnpm test:isolation`.

---

## 📁 Monorepo Directory Structure

```text
apiguard/
├── .apiguardrc.yaml                 # Static analysis & Quality Gate thresholds configuration
├── .github/
│   └── workflows/
│       └── ci.yml                   # GitHub Actions CI/CD Pipeline (4 Parallel Matrix Jobs)
├── docker-compose.yml               # PostgreSQL, Redis, RabbitMQ, Prometheus, Grafana, Loki, PgWeb, Adminer
├── package.json                     # Monorepo root scripts & dev engines (pnpm, turbo)
├── pnpm-workspace.yaml              # pnpm workspace definition
│
├── apps/
│   ├── admin-dashboard/             # React 18 + Vite Admin Control Panel (:5173)
│   │   ├── src/
│   │   │   ├── api/                 # API Clients (auth, users, account, apis, routes, settings, etc.)
│   │   │   ├── app/                 # Router, RoleRoute guard, AppShell
│   │   │   ├── components/          # Reusable UI (CustomSelect, Modal, CommandPalette, TopHeader, Sidebar)
│   │   │   └── features/            # Feature modules (auth, users, routes, rate-limits, analytics, logs, etc.)
│   │
│   └── api-gateway/                 # NestJS API Gateway (:3000)
│       └── src/
│           ├── authentication/      # JWT, API Key, and Unified Auth guards
│           ├── authorization/       # Scopes & RBAC evaluators
│           ├── catalog/             # Swagger UI aggregator & /api/catalog/openapi.json
│           ├── proxy/               # Reverse proxy service & DynamicRouteRegistry
│           └── rate-limit/          # Redis sliding-window Lua rate limiter
│
├── services/
│   ├── user-service/                # Identity & User Management (:3001 | user_db)
│   │   ├── migrations/              # SQL migrations 001 to 005 (auth, account security, admin users)
│   │   └── src/services/            # AuthService, UserService, AdminUserService, EmailService (SMTP/SendGrid)
│   │
│   ├── product-service/             # Catalog & Atomic Inventory (:3002 | product_db)
│   │   ├── migrations/              # SQL migrations 001 to 002 (products, categories, stock)
│   │   ├── src/controllers/         # Product, Category, Inventory controllers
│   │   └── src/events/              # RabbitMQ consumer for order.created (Pessimistic locking reservation)
│   │
│   ├── order-service/               # Order Processing & Saga (:3003 | order_db)
│   │   ├── migrations/              # SQL migrations 001 to 002 (orders, order items, audit)
│   │   ├── src/clients/             # Resilient HTTP clients for User & Product verification
│   │   └── src/events/              # Saga publisher & consumer for inventory events
│   │
│   └── api-management-service/      # Service & API Registry (:3004 | api_management_db)
│       ├── migrations/              # SQL migrations 001 to 006 (services, apis, routes, rate_limits, settings)
│       └── src/controllers/         # Service, API, Route, RateLimit, Consumer, Analytics, Logs, Settings
│
├── packages/
│   ├── cli/                         # @apiguard/cli static analysis engine (TS, ESLint, Semgrep, Gitleaks)
│   ├── shared-config/               # Typed environment variable loaders (Zod schemas)
│   ├── shared-events/               # RabbitMQ publisher/consumer abstractions & event contracts
│   ├── shared-logger/               # Structured JSON Winston logger with Loki integration
│   ├── shared-observability/        # Prometheus metrics interceptor & /metrics exporter
│   ├── shared-types/                # Shared DTOs, entities, enums, finding models
│   └── shared-utils/                # ResilientHttpClient (circuit breaker), crypto utilities, error envelopes
│
└── tests/
    └── database-isolation.spec.ts   # Automated physical database isolation test suite
```

---

## 📡 Service Ports & Direct Access Endpoints

| Service / Tool | Port | Database / Storage | Allowed User | Description |
| :--- | :--- | :--- | :--- | :--- |
| **API Gateway** | `3000` | Redis (:6379) | N/A | Edge reverse proxy, auth, rate limiting, Swagger UI `/docs` |
| **User Service** | `3001` | `user_db` | `user_svc_user` | Identity, JWT auth, 2FA, SMTP/SendGrid mailer |
| **Product Service** | `3002` | `product_db` | `product_svc_user` | Product catalog, pricing, atomic inventory |
| **Order Service** | `3003` | `order_db` | `order_svc_user` | Orders, checkout, Saga orchestrator |
| **API Management** | `3004` | `api_management_db` | `api_mgmt_user` | Service Registry, Routes, Policies, Keys, Settings |
| **Admin Dashboard** | `5173` | React 18 / Vite | N/A | Web management control panel |
| **PostgreSQL** | `5432` | 4 DBs | `postgres` | Relational database cluster |
| **Redis** | `6379` | In-Memory | N/A | Distributed rate limiting & route sync pub/sub |
| **RabbitMQ** | `5672` (`15672`) | Broker | `guest` | Asynchronous domain event bus & management UI |
| **Prometheus** | `9090` | Time-Series | N/A | Telemetry metrics scraper |
| **Grafana** | `3005` | Dashboard | `admin` | Telemetry visualization & charts |
| **Loki** | `3100` | Log Store | N/A | Centralized structured log streaming |
| **PgWeb** | `8081` | Web GUI | Any scoped DB user | Single-click lightweight database browser |
| **Adminer** | `8080` | Web GUI | Any scoped DB user | Full-featured multi-database management tool |

---

## 📖 OpenAPI / Swagger Documentation

Every microservice serves an interactive Swagger UI along with raw OpenAPI JSON definitions:

* **API Gateway (Unified Catalog)**: [http://localhost:3000/docs](http://localhost:3000/docs) (`/api/catalog/openapi.json`)
* **User Service**: [http://localhost:3001/docs](http://localhost:3001/docs) (`/openapi.json`)
* **Product Service**: [http://localhost:3002/docs](http://localhost:3002/docs) (`/openapi.json`)
* **Order Service**: [http://localhost:3003/docs](http://localhost:3003/docs) (`/openapi.json`)
* **API Management Service**: [http://localhost:3004/docs](http://localhost:3004/docs) (`/openapi.json`)

---

## 🚀 Quickstart Guide

### Prerequisites
* **Node.js**: >= 20.x
* **pnpm**: >= 10.x / 11.x
* **Docker & Docker Compose**: latest

### 1. Start Infrastructure Containers
```bash
docker compose up -d
```
*Spins up PostgreSQL (with `user_db`, `product_db`, `order_db`, `api_management_db`), Redis 7, RabbitMQ 3, Prometheus, Grafana, Loki, PgWeb, and Adminer.*

### 2. Install Dependencies & Build Workspace
```bash
pnpm install
pnpm build
```

### 3. Run Database Migrations & Seeds
```bash
# User Service (user_db)
pnpm --filter user-service db:migrate && pnpm --filter user-service db:seed

# Product Service (product_db)
pnpm --filter product-service db:migrate && pnpm --filter product-service db:seed

# Order Service (order_db)
pnpm --filter order-service db:migrate && pnpm --filter order-service db:seed

# API Management Service (api_management_db)
pnpm --filter api-management-service db:migrate && pnpm --filter api-management-service db:seed
```

### 4. Run Automated Tests
```bash
# 1. Verify strict physical PostgreSQL database isolation
pnpm test:isolation

# 2. Run all unit and integration test suites (21 tasks)
pnpm test
```

### 5. Run Static Analysis & Quality Gate Check
```bash
node packages/cli/dist/bin.js scan --staged=false
```

### 6. Launch All Services in Development Mode
```bash
pnpm dev
```
*Access the **Admin Dashboard** at [http://localhost:5173](http://localhost:5173) and the **API Gateway** at [http://localhost:3000](http://localhost:3000).*

---

## 🛡️ Static Analysis & Quality Gate CLI (`@apiguard/cli`)

Install the pre-commit hook in your local Git repository:
```bash
node packages/cli/dist/bin.js init
```

Evaluate code against quality gate thresholds:
```bash
# Scan staged files before commit
node packages/cli/dist/bin.js scan --staged

# Evaluate quality gate pass/fail exit code
node packages/cli/dist/bin.js gate
```

Configure thresholds and scanner rules in `.apiguardrc.yaml`:
```yaml
quality_gate:
  critical: 0
  high: 0
  medium: 10
  low: -1
  info: -1

scanners:
  typescript:
    enabled: true
  eslint:
    enabled: true
  prettier:
    enabled: true
  semgrep:
    enabled: true
  secrets:
    enabled: true
  dependencies:
    enabled: true
```

---

## 📜 License

Distributed under the ISC License. © 2026 APIGuard Contributors.