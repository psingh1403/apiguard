# APIGuard — Microservices Architecture Platform with Database-per-Service

APIGuard is a production-grade API Gateway & Microservices Platform built with **TypeScript**, **NestJS**, **PostgreSQL**, **Redis**, **RabbitMQ**, **Prometheus**, **Grafana**, and **Loki**.

---

## 🏛️ 1. Architecture Overview

APIGuard enforces a strict **Database-per-Service** pattern. Each microservice encapsulates its own business domain, private database, and independent migration lifecycle. Cross-service data is never shared via foreign keys or direct SQL queries; it is exchanged solely through resilient HTTP REST calls and asynchronous event-driven messaging.

```mermaid
graph TD
    Client[Web / Mobile Clients & Admin Dashboard] -->|HTTP / JSON| Gateway[API Gateway :3000]

    subgraph "Edge Infrastructure"
        Gateway -->|Sliding Window Counter| Redis[(Redis :6379)]
        Gateway -->|Reverse Proxy / Auth| UserSvc[User Service :3001]
        Gateway -->|Reverse Proxy| ProductSvc[Product Service :3002]
        Gateway -->|Reverse Proxy| OrderSvc[Order Service :3003]
    end

    subgraph "Microservices & Private Databases"
        UserSvc -->|user_svc_user| UserDB[(PostgreSQL: user_db)]
        ProductSvc -->|product_svc_user| ProductDB[(PostgreSQL: product_db)]
        OrderSvc -->|order_svc_user| OrderDB[(PostgreSQL: order_db)]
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
        Grafana[Grafana :3005] --> Prometheus
        Loki[Loki :3100] --> Grafana
    end
```

---

## 🗄️ 2. Database-per-Service & Security Isolation

### Database Ownership Principle

| Service | Database Name | Scoped User | Password | Allowed Access | Disallowed Access |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **User Service** | `user_db` | `user_svc_user` | `user_svc_pass_123` | `user_db` only | `product_db`, `order_db` (**DENIED**) |
| **Product Service** | `product_db` | `product_svc_user` | `product_svc_pass_123` | `product_db` only | `user_db`, `order_db` (**DENIED**) |
| **Order Service** | `order_db` | `order_svc_user` | `order_svc_pass_123` | `order_db` only | `user_db`, `product_db` (**DENIED**) |
| **Superuser / Admin** | `postgres` | `postgres` | `postgres` | Maintenance | For DB admin tools |

> **PostgreSQL Isolation Enforcement**: Default `PUBLIC` database connection permissions have been revoked (`REVOKE CONNECT ON DATABASE ... FROM PUBLIC`). Connecting to `product_db` with `user_svc_user` or to `user_db` with `order_svc_user` results in an immediate PostgreSQL rejection (`FATAL: permission denied`).

---

## 🖥️ 3. Direct PostgreSQL Database GUI Tools

APIGuard includes built-in web-based database management tools ready to connect immediately:

### A. PgWeb (Lightweight Single-Click UI)
- **URL**: [http://localhost:8081](http://localhost:8081)
- **Scheme**: `Standard Connection`
- **Host**: `postgres` (or `localhost` if connecting from host machine)
- **Port**: `5432`
- **User / Password**:
  - For `user_db`: `user_svc_user` / `user_svc_pass_123`
  - For `product_db`: `product_svc_user` / `product_svc_pass_123`
  - For `order_db`: `order_svc_user` / `order_svc_pass_123`
  - For superuser (all DBs): `postgres` / `postgres`

### B. Adminer (Full-Featured Multi-DB Tool)
- **URL**: [http://localhost:8080](http://localhost:8080)
- **System**: `PostgreSQL`
- **Server**: `postgres` (or `localhost`)
- **Username / Password / Database**: Connect with any service user and database listed above.

### C. pgAdmin 4 / DBeaver / TablePlus Guide
Connect with the following parameters:
- **Host**: `localhost`
- **Port**: `5432`
- **Maintenance Database**: `user_db`, `product_db`, or `order_db`
- **Username / Password**: Service credentials or `postgres` / `postgres`

---

## 📊 4. Database Schemas

### `user_db` (Owned exclusively by User Service)
- **`users`**: `id` (UUID PK), `email` (VARCHAR UNIQUE), `password_hash` (TEXT), `first_name`, `last_name`, `status` (`active`, `inactive`, `suspended`, `deactivated`), `email_verified` (BOOL), `created_at`, `updated_at`.
- **`roles`**: `id` (UUID PK), `name` (`admin`, `operator`, `auditor`, `user`), `description`, `created_at`.
- **`user_roles`**: `user_id` (FK), `role_id` (FK), `assigned_at`.
- **`refresh_tokens`**: `id` (UUID PK), `user_id` (FK), `token_hash`, `expires_at`, `is_revoked`, `created_at`.
- **`login_attempts`**: `id` (UUID PK), `email`, `ip_address`, `successful` (BOOL), `attempted_at`.

### `product_db` (Owned exclusively by Product Service)
- **`categories`**: `id` (UUID PK), `name` (VARCHAR), `slug` (VARCHAR UNIQUE), `created_at`, `updated_at`.
- **`products`**: `id` (UUID PK), `category_id` (FK categories), `name` (VARCHAR), `slug` (VARCHAR UNIQUE), `description`, `sku` (VARCHAR UNIQUE), `price` (NUMERIC 12,2), `currency` (VARCHAR), `status` (`draft`, `active`, `archived`, `out_of_stock`), `created_at`, `updated_at`.
- **`inventory`**: `id` (UUID PK), `product_id` (FK products UNIQUE), `available_qty` (INT >= 0), `reserved_qty` (INT >= 0), `created_at`, `updated_at`.
- **`product_prices`**: `id` (UUID PK), `product_id` (FK products), `price`, `currency`, `effective_date`.

### `order_db` (Owned exclusively by Order Service)
- **`orders`**: `id` (UUID PK), `order_number` (VARCHAR UNIQUE), `user_id` (UUID - **logical reference only, no cross-database foreign key**), `status` (`PENDING`, `CONFIRMED`, `PAID`, `SHIPPED`, `CANCELLED`, `FAILED`), `total_amount` (NUMERIC 12,2), `currency`, `shipping_address`, `created_at`, `updated_at`.
- **`order_items`**: `id` (UUID PK), `order_id` (FK orders), `product_id` (UUID - **logical reference only**), `product_name` (VARCHAR snapshot), `quantity` (INT > 0), `unit_price` (NUMERIC snapshot), `total_price` (NUMERIC), `created_at`.
- **`order_status_history`**: `id` (UUID PK), `order_id` (FK orders), `old_status`, `new_status`, `changed_at`, `changed_by` (audit trail).

---

## ⚡ 5. Order Flow & Event-Driven Architecture

When an order is created:
1. **API Gateway** intercepts `POST /api/v1/orders`, enforces Redis distributed rate limiting, injects `x-request-id` and `x-correlation-id`, and forwards to **Order Service**.
2. **Order Service** verifies user state by calling `GET /api/v1/users/:id` on **User Service** via `ResilientHttpClient` (with circuit breaker & retries).
3. **Order Service** verifies product state and current prices by calling `GET /api/v1/products/:id` on **Product Service**.
4. **Order Service** saves order in `order_db` in `PENDING` state with snapshot line items and price locks inside a local transaction.
5. **Order Service** publishes `OrderCreated` domain event to the `apiguard.events` topic exchange on **RabbitMQ**.
6. **Product Service** consumes `OrderCreated` event, locks inventory rows using atomic `SELECT FOR UPDATE`, and attempts reservation:
   - If stock is available: reserves stock and publishes `inventory.reserved` event.
   - If stock is insufficient: publishes `inventory.failed` event with failure reasons.
7. **Order Service** consumes inventory events:
   - On `inventory.reserved`: transitions order status to `CONFIRMED` and logs to `order_status_history`.
   - On `inventory.failed`: transitions order status to `CANCELLED` / `FAILED`.

---

## 🚀 6. Quickstart Guide

### Prerequisites
- Node.js >= 20
- pnpm >= 9
- Docker & Docker Compose

### 1. Start Infrastructure Containers
```bash
docker compose up -d
```
This starts PostgreSQL (with `user_db`, `product_db`, `order_db`), Redis, RabbitMQ, Prometheus, Grafana, Loki, PgWeb, and Adminer.

### 2. Install Dependencies & Build Workspace
```bash
pnpm install
pnpm build
```

### 3. Run Independent Migrations and Seeds
```bash
# Run User Service migrations and seeds on user_db
pnpm --filter user-service db:migrate
pnpm --filter user-service db:seed

# Run Product Service migrations and seeds on product_db
pnpm --filter product-service db:migrate
pnpm --filter product-service db:seed

# Run Order Service migrations and seeds on order_db
pnpm --filter order-service db:migrate
pnpm --filter order-service db:seed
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

## 📡 7. API Endpoints & Sample Workflows

### Authentication & Users (`user-service`)
```bash
# Register User
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"developer@apiguard.dev","password":"Password123!","firstName":"Jane","lastName":"Doe"}'

# Login
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"developer@apiguard.dev","password":"Password123!"}'

# Get User Profile
curl -X GET http://localhost:3000/api/v1/users/a0000000-0000-0000-0000-000000000004
```

### Products & Catalog (`product-service`)
```bash
# List Products
curl -X GET http://localhost:3000/api/v1/products

# Get Product Details
curl -X GET http://localhost:3000/api/v1/products/f0000000-0000-0000-0000-000000000001

# Check Product Inventory
curl -X GET http://localhost:3000/api/v1/inventory/f0000000-0000-0000-0000-000000000001
```

### Orders & Saga Workflow (`order-service`)
```bash
# Place an Order (triggers cross-service validation & RabbitMQ inventory reservation)
curl -X POST http://localhost:3000/api/v1/orders \
  -H "Content-Type: application/json" \
  -H "x-user-id: a0000000-0000-0000-0000-000000000004" \
  -d '{
    "items": [
      { "productId": "f0000000-0000-0000-0000-000000000002", "quantity": 1 }
    ],
    "shippingAddress": "100 Tech Blvd, Silicon Valley, CA"
  }'

# Get Order by ID
curl -X GET http://localhost:3000/api/v1/orders/10000000-0000-0000-0000-000000000001
```

### Observability & Health
- **API Gateway Metrics**: `http://localhost:3000/metrics`
- **User Service Metrics**: `http://localhost:3001/metrics`
- **Product Service Metrics**: `http://localhost:3002/metrics`
- **Order Service Metrics**: `http://localhost:3003/metrics`
- **Prometheus Dashboard**: `http://localhost:9090`
- **Grafana Dashboards**: `http://localhost:3005` (admin / admin)
- **RabbitMQ Management**: `http://localhost:15672` (guest / guest)
- **PgWeb**: `http://localhost:8081`
- **Adminer**: `http://localhost:8080`

---

## 🔒 Security & Architecture Compliance Check

- [x] Strict Database-per-Service (`user_db`, `product_db`, `order_db`)
- [x] Dedicated scoped database users (`user_svc_user`, `product_svc_user`, `order_svc_user`)
- [x] Revoked `PUBLIC` connection rights to enforce database isolation
- [x] Independent migration and seed runners per service
- [x] Zero cross-database foreign keys
- [x] Resilient REST clients with circuit breaker and retries for synchronous validation
- [x] RabbitMQ asynchronous event pub/sub topic exchange (`apiguard.events`)
- [x] Correlation ID & Request ID propagation across gateway, HTTP clients, and event bus
- [x] Distributed Redis sliding-window rate limiting
- [x] Automated isolation test suite (`tests/database-isolation.spec.ts`)