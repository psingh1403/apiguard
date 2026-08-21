# APIGuard — Microservices Architecture Platform & API Platform Foundation

APIGuard is a production-grade API Gateway & Microservices Platform built with **TypeScript**, **NestJS**, **PostgreSQL**, **Redis**, **RabbitMQ**, **Prometheus**, **Grafana**, and **Loki**, featuring a complete API Management & Foundation Layer.

---

## 🏛️ 1. Architecture Overview

APIGuard enforces a strict **Database-per-Service** pattern. Each microservice encapsulates its own business domain, private database, and independent migration lifecycle. Cross-service data is never shared via foreign keys or direct SQL queries; it is exchanged solely through resilient HTTP REST calls and asynchronous event-driven messaging.

```mermaid
graph TD
    Client[Web / Mobile Clients & React Admin Dashboard] -->|HTTP / JSON| Gateway[API Gateway :3000]

    subgraph "Edge & Documentation"
        Gateway -->|Unified Catalog & Swagger UI| SwaggerDoc[/docs & /api/catalog/openapi.json]
        Gateway -->|Distributed Sliding Window| Redis[(Redis :6379)]
    end

    subgraph "Microservices & Private Databases"
        Gateway -->|Reverse Proxy / Auth| UserSvc[User Service :3001]
        Gateway -->|Reverse Proxy| ProductSvc[Product Service :3002]
        Gateway -->|Reverse Proxy| OrderSvc[Order Service :3003]
        Gateway -->|Reverse Proxy / API Mgmt| ApiMgmtSvc[API Management Service :3004]

        UserSvc -->|user_svc_user| UserDB[(PostgreSQL: user_db)]
        ProductSvc -->|product_svc_user| ProductDB[(PostgreSQL: product_db)]
        OrderSvc -->|order_svc_user| OrderDB[(PostgreSQL: order_db)]
        ApiMgmtSvc -->|api_mgmt_user| ApiMgmtDB[(PostgreSQL: api_management_db)]
    end

    subgraph "Synchronous Resilient REST"
        OrderSvc -.->|1. Validate User (Circuit Breaker)| UserSvc
        OrderSvc -.->|2. Validate Product & Price| ProductSvc
    end

    subgraph "Asynchronous Event Bus"
        OrderSvc ==>|OrderCreated| RabbitMQ{RabbitMQ Exchange<br/>apiguard.events}
        RabbitMQ ==>|OrderCreated| ProductSvc
        ProductSvc ==>|InventoryReserved / Failed| RabbitMQ
        RabbitMQ ==>|InventoryReserved / Failed| OrderSvc
        OrderSvc ==>|OrderConfirmed / Cancelled| RabbitMQ
    end

    subgraph "Observability Stack"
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

## 🗄️ 2. Database-per-Service & Security Isolation

### Database Ownership Principle

| Service | Database Name | Scoped User | Password | Allowed Access | Disallowed Access |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **User Service** | `user_db` | `user_svc_user` | `user_svc_pass_123` | `user_db` only | `product_db`, `order_db`, `api_management_db` (**DENIED**) |
| **Product Service** | `product_db` | `product_svc_user` | `product_svc_pass_123` | `product_db` only | `user_db`, `order_db`, `api_management_db` (**DENIED**) |
| **Order Service** | `order_db` | `order_svc_user` | `order_svc_pass_123` | `order_db` only | `user_db`, `product_db`, `api_management_db` (**DENIED**) |
| **API Management** | `api_management_db` | `api_mgmt_user` | `api_mgmt_pass_123` | `api_management_db` only | `user_db`, `product_db`, `order_db` (**DENIED**) |
| **Superuser / Admin** | `postgres` | `postgres` | `postgres` | Maintenance | For DB admin tools |

> **PostgreSQL Isolation Enforcement**: Default `PUBLIC` database connection permissions have been revoked (`REVOKE CONNECT ON DATABASE ... FROM PUBLIC`). Connecting across database boundaries results in an immediate PostgreSQL rejection (`FATAL: permission denied`).

---

## 📖 3. Interactive OpenAPI / Swagger Documentation

Every microservice exposes its own dedicated Swagger UI and OpenAPI schema, in addition to the Gateway's Unified Platform Catalog:

| Service | Swagger UI | Raw OpenAPI JSON | Description |
| :--- | :--- | :--- | :--- |
| **API Gateway (Unified Catalog)** | [http://localhost:3000/docs](http://localhost:3000/docs) | `http://localhost:3000/api/catalog/openapi.json` | Aggregated multi-service documentation |
| **User Service** | [http://localhost:3001/docs](http://localhost:3001/docs) | `http://localhost:3001/openapi.json` | Authentication, tokens, users |
| **Product Service** | [http://localhost:3002/docs](http://localhost:3002/docs) | `http://localhost:3002/openapi.json` | Catalog, inventory, categories |
| **Order Service** | [http://localhost:3003/docs](http://localhost:3003/docs) | `http://localhost:3003/openapi.json` | Orders, checkout, status audit |
| **API Management Service** | [http://localhost:3004/docs](http://localhost:3004/docs) | `http://localhost:3004/openapi.json` | Services, APIs, API keys, versions |

---

## 🔑 4. API Key & Dual Authentication

APIGuard supports dual authentication at the API Gateway:
1. **JWT Bearer Token**: `Authorization: Bearer <token>`
2. **Hashed API Key**: `X-API-Key: ag_live_...`

### Security Guarantees:
- **Zero Raw Secret Persistence**: API Key secrets are never stored in plain text. Only the SHA-256 hash (`key_hash`) and masked prefix (`ag_live_xxxx...`) are saved in `api_management_db`.
- **Display Once**: The full key secret is returned strictly once upon creation or rotation.
- **Instant Revocation & Rotation**: Revoking a key immediately invalidates incoming gateway traffic.

---

## 🛡️ 5. Role-Based Access Control (RBAC)

APIGuard enforces strict role-based and scope-based permissions:

| Role | Description | Key Permissions |
| :--- | :--- | :--- |
| **admin** | Full platform root access | `*` (All API, Service, API Key, User, Audit capabilities) |
| **operator** | Operational management | `api:read`, `api:update`, `service:read`, `service:update`, `api-key:read`, `api-key:create`, `api-key:revoke` |
| **auditor** | Security and compliance audit | `api:read`, `service:read`, `api-key:read`, `audit:read`, `analytics:read` |
| **user** | End-user consumer | `user:read`, `user:update` |

---

## 🖥️ 6. Direct PostgreSQL Database GUI Tools

APIGuard includes built-in web-based database management tools ready to connect immediately:

### A. PgWeb (Lightweight Single-Click UI)
- **URL**: [http://localhost:8081](http://localhost:8081)
- **Host**: `postgres` (or `localhost` from host)
- **Port**: `5432`
- **Users**: `user_svc_user`, `product_svc_user`, `order_svc_user`, `api_mgmt_user`, or `postgres`

### B. Adminer (Full-Featured Multi-DB Tool)
- **URL**: [http://localhost:8080](http://localhost:8080)
- **System**: `PostgreSQL`
- **Server**: `postgres` (or `localhost`)

---

## ⚡ 7. Order Flow & Event-Driven Saga

1. **API Gateway** intercepts `POST /api/v1/orders`, enforces Redis distributed rate limiting, injects `x-request-id` and `x-correlation-id`, and forwards to **Order Service**.
2. **Order Service** verifies user state by calling `GET /api/v1/users/:id` on **User Service** via `ResilientHttpClient` (with circuit breaker & retries).
3. **Order Service** verifies product state and current prices by calling `GET /api/v1/products/:id` on **Product Service**.
4. **Order Service** saves order in `order_db` in `PENDING` state inside a local transaction.
5. **Order Service** publishes `OrderCreated` domain event to the `apiguard.events` topic exchange on **RabbitMQ**.
6. **Product Service** consumes `OrderCreated` event, locks inventory rows using atomic `SELECT FOR UPDATE`, and attempts reservation:
   - If stock is available: reserves stock and publishes `inventory.reserved` event.
   - If stock is insufficient: publishes `inventory.failed` event with failure reasons.
7. **Order Service** consumes inventory events:
   - On `inventory.reserved`: transitions order status to `CONFIRMED`.
   - On `inventory.failed`: transitions order status to `CANCELLED` / `FAILED`.

---

## 🚀 8. Quickstart Guide

### Prerequisites
- Node.js >= 20
- pnpm >= 9
- Docker & Docker Compose

### 1. Start Infrastructure Containers
```bash
docker compose up -d
```
This starts PostgreSQL (with `user_db`, `product_db`, `order_db`, `api_management_db`), Redis, RabbitMQ, Prometheus, Grafana, Loki, PgWeb, and Adminer.

### 2. Install Dependencies & Build Workspace
```bash
pnpm install
pnpm build
```

### 3. Run Independent Migrations and Seeds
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

### 4. Run Automated Database Isolation & Unit Tests
```bash
# Test strict database isolation and security boundaries
pnpm test:isolation

# Run all test suites across the monorepo
pnpm test
```

### 5. Start Development Servers
```bash
pnpm dev
```

---

## 📡 9. Summary of Platform Services & Ports

| Service | Port | Database | Primary Role |
| :--- | :--- | :--- | :--- |
| **API Gateway** | `3000` | N/A (Redis Cache) | Reverse proxy, rate limiting, JWT/API-key auth, Swagger UI `/docs` |
| **User Service** | `3001` | `user_db` | Identity, JWT authentication, user profile |
| **Product Service** | `3002` | `product_db` | Product catalog, pricing, atomic inventory |
| **Order Service** | `3003` | `order_db` | Orders, status auditing, Saga orchestration |
| **API Management** | `3004` | `api_management_db` | Service Registry, API Registry, API Keys, Versioning |
| **Admin Dashboard** | `5173` | React / Vite | Interactive Catalog, Try-It-Out, API Keys, RBAC, Metrics |
| **PostgreSQL** | `5432` | 4 Isolated DBs | Relational database cluster |
| **Redis** | `6379` | In-Memory | Distributed sliding-window rate limiting |
| **RabbitMQ** | `5672` (`15672`) | Message Broker | Asynchronous domain event bus |
| **Prometheus** | `9090` | Time-Series DB | Metrics scraping from all microservices |
| **Grafana** | `3005` | Dashboard | Visual platform telemetry & dashboards |
| **Loki** | `3100` | Log Aggregator | Centralized structured log streaming |
| **PgWeb** | `8081` | Web GUI | Direct web table browser |
| **Adminer** | `8080` | Web GUI | Multi-database management |