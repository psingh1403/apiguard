# 🛡️ APIGuard — Enterprise API Gateway & Microservices Platform

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg?logo=typescript)](https://www.typescriptlang.org/)
[![NestJS](https://img.shields.io/badge/NestJS-11.0-ea2845.svg?logo=nestjs)](https://nestjs.com/)
[![React](https://img.shields.io/badge/React-19-61dafb.svg?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.2-646cff.svg?logo=vite)](https://vitejs.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791.svg?logo=postgresql)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-7-dc382d.svg?logo=redis)](https://redis.io/)
[![RabbitMQ](https://img.shields.io/badge/RabbitMQ-3-ff6600.svg?logo=rabbitmq)](https://www.rabbitmq.com/)
[![Prometheus](https://img.shields.io/badge/Prometheus-Monitoring-e6522c.svg?logo=prometheus)](https://prometheus.io/)
[![Grafana](https://img.shields.io/badge/Grafana-Telemetry-f46800.svg?logo=grafana)](https://grafana.com/)
[![Loki](https://img.shields.io/badge/Loki-Logging-f5a623.svg?logo=grafana)](https://grafana.com/oss/loki/)
[![License](https://img.shields.io/badge/License-ISC-green.svg)](LICENSE)

> **A production-oriented, poly-repo-ready API Gateway and distributed microservices platform featuring physical database-per-service isolation, dynamic reverse proxying with longest-prefix routing, atomic Redis sliding-window rate limiting, dual JWT & SHA-256 API key cryptography, an asynchronous event-driven Saga orchestrator, a static analysis & SAST security CLI (`@apiguard/cli`), and a dark-mode React 19 Admin Control Panel.**

---

## 📑 Table of Contents

- [🚀 Overview](#-overview)
- [🎯 Problem Statement & Business Motivation](#-problem-statement--business-motivation)
- [✨ Key Platform Features](#-key-platform-features)
- [🏗️ System Architecture](#️-system-architecture)
- [🔄 Request & Data Workflows](#-request--data-workflows)
- [🤖 AI / LLM Readiness & AI Security](#-ai--llm-readiness--ai-security)
- [🧩 Technology Stack](#-technology-stack)
- [🗄️ Database Design & Physical Isolation](#️-database-design--physical-isolation)
- [🔐 Security & Cryptography](#-security--cryptography)
- [🛡️ Static Analysis & Quality Gate CLI (`@apiguard/cli`)](#️-static-analysis--quality-gate-cli-apiguardcli)
- [🔌 API Documentation & OpenAPI Catalog](#-api-documentation--openapi-catalog)
- [🖥️ React Admin Dashboard](#️-react-admin-dashboard)
- [📁 Repository Structure](#-repository-structure)
- [🧪 Testing & Verification](#-testing--verification)
- [📸 Screenshots & Visual Tour](#-screenshots--visual-tour)
- [⚙️ Local Development Setup](#️-local-development-setup)
- [🐳 Docker Infrastructure](#-docker-infrastructure)
- [🧠 Engineering Decisions & Architectural Trade-offs](#-engineering-decisions--architectural-trade-offs)
- [📈 Scalability Considerations](#-scalability-considerations)
- [⚠️ Known Limitations & Boundaries](#️-known-limitations--boundaries)
- [🗺️ Project Roadmap](#️-project-roadmap)
- [💼 What This Project Demonstrates](#-what-this-project-demonstrates)
- [📄 License](#-license)
- [👨‍💻 Author](#-author)

---

## 🚀 Overview

**APIGuard** is an enterprise-inspired distributed system engineered to solve the core infrastructural, security, and orchestration challenges common in modern microservice architectures. 

Rather than deploying a monolithic backend or relying on third-party black-box proxies, APIGuard implements an end-to-end edge-to-service topology:
- **API Gateway (`apps/api-gateway`)**: Edge reverse proxy with dynamic route resolution, Redis-backed sliding-window rate limiting, unified OpenAPI catalog aggregation, and dual-mode ingress authentication.
- **4 Autonomous Microservices (`services/*`)**: Identity & User Management (`user-service`), Catalog & Atomic Inventory (`product-service`), Order Fulfillment Saga (`order-service`), and Gateway Control Plane (`api-management-service`).
- **Strict Database-per-Service**: 4 independent PostgreSQL databases (`user_db`, `product_db`, `order_db`, `api_management_db`) with discrete database credentials and database-level permission revocation to physically prevent cross-service data coupling.
- **Hybrid Communication**: Synchronous circuit-breaker HTTP clients (`ResilientHttpClient`) for read validations combined with asynchronous message-broker events over RabbitMQ for eventual consistency transactions.
- **Admin Control Panel (`apps/admin-dashboard`)**: Modern React 19 + Vite dashboard featuring live telemetry metrics, dynamic route management, API key provisioning, consumer governance, and security audit logging.
- **Developer Security Tooling (`packages/cli`)**: Standalone TypeScript CLI (`@apiguard/cli`) executing 6 static analysis engines (TypeScript, ESLint, Prettier, Semgrep SAST, Gitleaks secrets scanner, and dependency audit) with configurable quality gate thresholds for CI/CD and Git pre-commit hooks.

---

## 🎯 Problem Statement & Business Motivation

### The Challenge
When scaling backend systems from monoliths to microservices, engineering teams frequently encounter critical architectural failure modes:
1. **Accidental Database Coupling**: Services query each other's databases directly or share database users, creating hidden schema locks, cascading failures, and breaking deployment autonomy.
2. **Distributed Race Conditions & Overselling**: Concurrent checkout requests create double-spending or stock overselling if inventory operations lack row-level transactional isolation.
3. **Gateway Re-deployment Bottlenecks**: Modifying upstream routes, rate limits, or API policies often requires full gateway restarts or manual config file deployments.
4. **Secret Sprawl & Security Debt**: Cryptographic tokens and API keys leaked into version control, combined with raw API keys stored in databases, expose systems to high-severity breach vectors.
5. **Brittle Inter-Service Calls**: Cascading timeouts occur when downstream microservices degrade without circuit breakers or retry backoffs.

### The Engineering Solution
APIGuard addresses these challenges through practical, enterprise-grade software patterns:
- **Physical PostgreSQL isolation** with custom roles and revoked `PUBLIC` database privileges.
- **Distributed Saga transactions** using RabbitMQ domain events with row-level pessimistic locking (`SELECT FOR UPDATE`).
- **Dynamic in-memory route compilation** with Redis Pub/Sub (`apiguard:events:routes`) instant invalidation.
- **Zero raw secret persistence** using SHA-256 API key hashing, salted Bcrypt password storage, and TOTP 2FA.
- **Integrated SAST & secret scanning** directly in the developer's pre-commit lifecycle to block vulnerabilities before code reaches production.

---

## ✨ Key Platform Features

### 1. 🌐 Edge API Gateway (`apps/api-gateway` - `:3000`)
* **Dynamic Longest-Prefix Reverse Proxy**: In-memory routing table synchronized with `api-management-service` and hot-reloaded via Redis Pub/Sub events.
* **Distributed Sliding-Window Rate Limiter**: Redis Lua-backed atomic sliding-window algorithm emitting standard RFC headers (`X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`) with automatic fail-open resiliency.
* **Dual Ingress Authentication**: Intercepts and validates both `Authorization: Bearer <jwt>` and SHA-256 hashed API Keys (`X-API-Key: ag_live_...`).
* **OpenAPI Documentation Aggregator**: Dynamic catalog endpoint (`/api/catalog/openapi.json`) and Swagger UI (`/docs`) aggregating specifications across all active microservices.

### 2. 👤 Identity & User Service (`services/user-service` - `:3001`)
* **Full Authentication Lifecycle**: Bcrypt password hashing, JWT token rotation (`/auth/refresh`), logout, brute-force lockouts (5 failed attempts ➔ 15m lockout), and email verification.
* **Account Security Center**: Time-based One-Time Password (TOTP) 2FA provisioning with QR codes and emergency backup recovery codes.
* **Active Session Management**: Redis/PostgreSQL session tracking with individual session revocation and bulk "revoke all other sessions" capabilities.
* **Transactional Email Engine**: Multi-provider email engine supporting **SMTP** (Amazon SES, Mailgun, Postmark) and **SendGrid v3 REST API** with branded dark-mode HTML templates and console fallback.
* **Admin User Governance**: Paginated user listing, role transitions (`admin`, `operator`, `auditor`, `user`), status toggles (`active`, `pending`, `suspended`, `locked`), and account unlock dialogs.

### 3. 📦 Catalog & Atomic Inventory Service (`services/product-service` - `:3002`)
* **Product & Category Taxonomy**: Catalog CRUD, category hierarchical tagging, stock thresholds, and status flags.
* **Pessimistic Inventory Locking**: Row-level locking via PostgreSQL `SELECT FOR UPDATE` during reservation workflows to guarantee zero stock overselling under concurrent checkout load.
* **RabbitMQ Saga Participant**: Subscribes to `order.created` domain events, executes atomic reservations, and dispatches `inventory.reserved` or `inventory.failed`.

### 4. 🛒 Order Processing & Saga Service (`services/order-service` - `:3003`)
* **Transactional Order Placement**: Order lifecycle management (`PENDING` ➔ `CONFIRMED` / `CANCELLED` / `FAILED`) with immutable pricing snapshots and status audit history.
* **Resilient Inter-Service HTTP Client**: Synchronous verification of user identity (`user-service`) and product pricing (`product-service`) using `ResilientHttpClient` with configurable timeout, exponential backoff retries, and circuit breaker trip thresholds.
* **Saga Orchestrator**: Dispatches `order.created` to RabbitMQ, coordinates inventory events, and updates order states asynchronously.

### 5. 🎛️ API Management & Control Plane (`services/api-management-service` - `:3004`)
* **Service & Route Registry**: Dynamic ingress route CRUD with upstream URL path rewriting, timeout policies, and Redis Pub/Sub invalidation triggers.
* **Multi-Dimensional Rate Limit Policies**: Define granular rate-limiting rules across `IP`, `API_KEY`, `USER`, `ROUTE`, and `GLOBAL` dimensions.
* **Consumer Management & API Key Cryptography**: Application client registry, secret-revealed-once modal, SHA-256 hashing, key rotation, and instant revocation.
* **OpenAPI Semantic Schema Diff Engine**: Automated schema comparison classifying endpoint and parameter changes into **Breaking** vs. **Non-Breaking** modifications.
* **Platform Configuration Center**: 7-tab gateway configuration management (Security, Routing, Rate Limiting, Proxy, Logging, Cache, Notifications) with live persistence and audit logging.

### 6. 🛡️ Static Analysis & Quality Gate CLI (`packages/cli` - `@apiguard/cli`)
* **CLI Commands**: `apiguard init` (pre-commit hook setup), `apiguard scan` (multi-scanner execution), and `apiguard gate` (threshold pass/fail evaluation).
* **6 Built-in Security & Quality Scanners**:
  1. **TypeScript**: `tsc --noEmit` diagnostic compilation verifier.
  2. **ESLint**: Code quality and best practices linter aggregator.
  3. **Prettier**: AST formatting verification.
  4. **Semgrep SAST**: Security scanner detecting SQL Injection via string interpolation, dynamic `eval()`, unsafe `child_process.exec`, prototype pollution, and disabled TLS (`rejectUnauthorized: false`).
  5. **Gitleaks Secrets**: Regex detection for AWS keys, private RSA keys, GitHub PATs, SendGrid keys, OpenAI API keys, Stripe secrets, and plaintext database URLs.
  6. **Dependency Audit**: `npm/pnpm audit` vulnerability parser.
* **Git Pre-Commit Hook Integration**: Automatically prevents commits if violations exceed configured thresholds (`CRITICAL: 0`, `HIGH: 0`, `MEDIUM: 10`).

### 7. 🖥️ React 19 Admin Dashboard (`apps/admin-dashboard` - `:5173`)
* **Modern Glassmorphic UI**: High-density dark mode design with TailwindCSS v4, Lucide icons, and Recharts visualization.
* **14 Integrated Management Modules**: Overview Dashboard, Admin User Management, Account Security Center, Microservices Registry, API Catalog & Schema Diff Explorer, API Gateway Dynamic Routes, Rate Limiting Policies, Consumers & API Keys, Traffic Analytics, Request Logs & Trace Waterfall Explorer, Security Center & RBAC Matrix, System Observability & Gauges, Incident Alerts & Rules, and Gateway Settings.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    Client["Web / Mobile Clients & React 19 Admin Dashboard (:5173)"] -->|HTTP / JSON| Gateway["API Gateway (:3000)"]

    subgraph EdgePlatform ["Edge, Security & Platform Layer"]
        Gateway -->|Sliding Window Rate Limiting| Redis[("Redis (:6379)")]
        Gateway -.->|Pub/Sub Route Invalidation: apiguard:events:routes| Redis
        Gateway -->|Unified Catalog Aggregator| SwaggerDoc["Swagger UI (/docs)"]
    end

    subgraph MicroservicesCluster ["Microservices & Isolated Databases"]
        Gateway -->|Reverse Proxy / Auth| UserSvc["User Service (:3001)"]
        Gateway -->|Reverse Proxy / Router| ProductSvc["Product Service (:3002)"]
        Gateway -->|Reverse Proxy / Router| OrderSvc["Order Service (:3003)"]
        Gateway -->|Reverse Proxy / Registry| ApiMgmtSvc["API Management Service (:3004)"]

        UserSvc -->|user_svc_user| UserDB[("PostgreSQL: user_db")]
        ProductSvc -->|product_svc_user| ProductDB[("PostgreSQL: product_db")]
        OrderSvc -->|order_svc_user| OrderDB[("PostgreSQL: order_db")]
        ApiMgmtSvc -->|api_mgmt_user| ApiMgmtDB[("PostgreSQL: api_management_db")]
    end

    subgraph SyncResilience ["Synchronous Resilient REST (ResilientHttpClient)"]
        OrderSvc -.->|1. Validate User (Circuit Breaker)| UserSvc
        OrderSvc -.->|2. Validate Product & Price Snapshot| ProductSvc
    end

    subgraph AsyncSaga ["Asynchronous Event-Driven Saga (RabbitMQ)"]
        OrderSvc ==>|order.created| RabbitMQ{"RabbitMQ Exchange: apiguard.events"}
        RabbitMQ ==>|order.created| ProductSvc
        ProductSvc ==>|inventory.reserved / failed (Pessimistic Locks)| RabbitMQ
        RabbitMQ ==>|inventory.reserved / failed| OrderSvc
        OrderSvc ==>|order.confirmed / cancelled| RabbitMQ
    end

    subgraph TelemetryStack ["Observability & Telemetry"]
        Prometheus["Prometheus (:9090)"] -.->|Scrapes /metrics| Gateway
        Prometheus -.->|Scrapes /metrics| UserSvc
        Prometheus -.->|Scrapes /metrics| ProductSvc
        Prometheus -.->|Scrapes /metrics| OrderSvc
        Prometheus -.->|Scrapes /metrics| ApiMgmtSvc
        Grafana["Grafana (:3005)"] --> Prometheus
        Loki["Loki (:3100)"] --> Grafana
    end
```

---

## 🔄 Request & Data Workflows

### 1. Ingress Request Flow & Dynamic Proxying
```text
Client Request
    │
    ▼
API Gateway (:3000)
    │
    ├─► 1. Correlation & Trace Injection (X-Request-Id, X-Trace-Id)
    ├─► 2. Ingress Authentication (JWT Bearer Token OR SHA-256 API Key)
    ├─► 3. Redis Sliding-Window Rate Limiting (Atomic Lua multi-counter)
    ├─► 4. Dynamic Route Matching (Longest-prefix algorithm against in-memory registry)
    │
    ▼
Downstream Microservice (:3001 - :3004)
    │
    ├─► 5. Database Transaction Execution (Scoped DB User)
    │
    ▼
JSON Response Envelope (standard success/error schema with latency metadata)
    │
    ▼
Client
```

### 2. Order Placement & Asynchronous Inventory Saga
```text
User initiates Checkout (POST /api/v1/orders)
    │
    ▼
Order Service (:3003)
    │
    ├─► Step 1 (Sync REST): Pre-validate User active status with User Service via ResilientHttpClient
    ├─► Step 2 (Sync REST): Verify Product availability & fetch Price snapshot from Product Service
    ├─► Step 3 (Database): Insert Order with status 'PENDING' in order_db
    ├─► Step 4 (Message Bus): Publish 'order.created' event to RabbitMQ (Exchange: apiguard.events)
    │
    ▼
Product Service (:3002) Consumer
    │
    ├─► Step 5 (Database): Acquire row-level pessimistic lock: SELECT FOR UPDATE on stock row
    ├─► Step 6 (Decision):
    │      ├─ [Stock Available]: Decrement stock, increment reserved, publish 'inventory.reserved'
    │      └─ [Insufficient Stock]: Publish 'inventory.failed'
    │
    ▼
Order Service (:3003) Consumer
    │
    ├─► Step 7: On 'inventory.reserved' ──► Transition Order status to 'CONFIRMED'
    └─► Step 8: On 'inventory.failed'   ──► Transition Order status to 'CANCELLED' (Out of Stock)
```

---

## 🤖 AI / LLM Readiness & AI Security

### How AI Security is Implemented in APIGuard
While APIGuard focuses on core infrastructure and microservice governance, it provides specialized **AI Supply Chain Security & Token Governance** within its static analysis and security engines:

1. **AI Credential & Secret Leaks Scanner**:
   - Built directly into `@apiguard/cli` (`GitleaksScanner`), APIGuard actively scans source repositories for leaked **OpenAI API Keys** (`sk-[a-zA-Z0-9]{32,64}`), AI model service tokens, database credentials, and cloud provider access keys before commits or builds can succeed.
2. **AI Gateway Architecture Readiness**:
   - The Gateway's dynamic route compilation, upstream timeout policies, and multi-dimensional sliding-window rate limiters are designed to proxy high-latency, streaming LLM backends (e.g., local Ollama instances or external AI endpoints) with customized timeouts and burst limits.
3. **OpenAPI Schema Diff Engine for AI Agents**:
   - Autonomous AI agents and LLM tool-calling mechanisms depend on stable OpenAPI contracts. APIGuard's built-in **Schema Diff Service** automatically detects breaking contract modifications (e.g., removed endpoints, changed payload schemas, modified required parameters) to prevent AI integration failures.

> **Note on AI Capabilities**: Direct generative LLM features (such as natural language API querying, automated schema migration copilots, and AI log anomaly detection) are part of the platform's architectural roadmap rather than implemented runtime services.

---

## 🧩 Technology Stack

| Layer | Technologies | Implementation Details |
| :--- | :--- | :--- |
| **Edge API Gateway** | **NestJS 11**, **Fastify**, **Axios** | Dynamic reverse proxy, longest-prefix routing, Redis subscriber, Swagger UI catalog |
| **Frontend Dashboard**| **React 19**, **Vite 8**, **TypeScript 5.7**, **TailwindCSS v4**, **Recharts**, **React Router v7**, **Lucide** | Dark-mode glassmorphic control panel, real-time telemetry graphs, try-it-out API drawer, RBAC guards |
| **Backend Microservices** | **Node.js 20+**, **NestJS 11**, **TypeScript 5.7** | Modular domain architecture, repository pattern, DTO validation, custom decorators |
| **Database & Persistence**| **PostgreSQL 16**, **`pg` Driver** | Database-per-service isolation, raw SQL migrations, transactional row-level pessimistic locking (`SELECT FOR UPDATE`) |
| **In-Memory & Cache** | **Redis 7 (Alpine)**, **`ioredis`** | Sliding-window Lua rate limiter, Pub/Sub route synchronization (`apiguard:events:routes`) |
| **Message Broker** | **RabbitMQ 3 (Management Alpine)**, **`amqplib`** | Asynchronous topic exchanges (`apiguard.events`), domain event publishing, Saga state orchestration |
| **Static Analysis CLI** | **`@apiguard/cli`**, **TypeScript**, **Semgrep**, **ESLint**, **Prettier** | 6-engine static analysis suite, AST checking, SAST vulnerability scanner, Gitleaks secrets detection |
| **Observability & Logs**| **Prometheus**, **Grafana**, **Loki**, **Winston** | Scraped `/metrics` endpoints, Prometheus metrics exporter, structured JSON logging with Loki ingestion |
| **Monorepo Tooling** | **pnpm Workspaces (v11)**, **Turborepo** | Cached task execution, parallel builds, type-checking, and isolated package distribution |
| **Containerization** | **Docker**, **Docker Compose** | Multi-container orchestration (PostgreSQL, Redis, RabbitMQ, Prometheus, Grafana, Loki, PgWeb, Adminer) |

---

## 🗄️ Database Design & Physical Isolation

### Strict Database-per-Service Isolation Matrix

APIGuard enforces physical isolation at the PostgreSQL database cluster level. Each microservice is granted access strictly to its own database. Default `PUBLIC` connection rights are revoked:

| Service | Database Name | Scoped User | Scoped Password | Allowed Access | Cross-Database Connection |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **User Service** | `user_db` | `user_svc_user` | `user_svc_pass_123` | `user_db` only | **BLOCKED & REJECTED** |
| **Product Service** | `product_db` | `product_svc_user` | `product_svc_pass_123` | `product_db` only | **BLOCKED & REJECTED** |
| **Order Service** | `order_db` | `order_svc_user` | `order_svc_pass_123` | `order_db` only | **BLOCKED & REJECTED** |
| **API Management** | `api_management_db` | `api_mgmt_user` | `api_mgmt_pass_123` | `api_management_db` only | **BLOCKED & REJECTED** |
| **Superuser / Admin** | `postgres` | `postgres` | `postgres` | Cluster maintenance | Adminer & PgWeb tools only |

> **Automated Isolation Verification**: The physical isolation boundaries are verified automatically via Jest in [`tests/database-isolation.spec.ts`](file:///c:/pushpendra/apiguard/tests/database-isolation.spec.ts), which validates that unauthorized cross-database queries fail at the PostgreSQL permission check layer.

### Entity Relationship Diagram (Microservices Schema)

```mermaid
erDiagram
    %% User Service Schema (user_db)
    USERS {
        uuid id PK
        string email UK
        string password_hash
        string first_name
        string last_name
        string role "admin | operator | auditor | user"
        string status "ACTIVE | SUSPENDED | LOCKED | PENDING_VERIFICATION"
        boolean email_verified
        int failed_login_attempts
        timestamptz locked_until
    }
    USER_SESSIONS {
        uuid id PK
        uuid user_id FK
        string refresh_token_hash
        string ip_address
        string user_agent
        boolean is_active
        timestamptz expires_at
    }
    USER_TWO_FACTOR {
        uuid id PK
        uuid user_id FK
        string secret
        boolean is_enabled
        string_array backup_codes
    }
    USER_AUDIT_LOGS {
        uuid id PK
        uuid user_id FK
        string action
        string ip_address
        jsonb details
        timestamptz created_at
    }
    USERS ||--o{ USER_SESSIONS : "owns"
    USERS ||--o| USER_TWO_FACTOR : "secures"
    USERS ||--o{ USER_AUDIT_LOGS : "generates"

    %% Product Service Schema (product_db)
    CATEGORIES {
        uuid id PK
        string name
        string slug UK
        string description
    }
    PRODUCTS {
        uuid id PK
        uuid category_id FK
        string name
        string sku UK
        decimal price
        int stock_quantity
        int reserved_quantity
        int low_stock_threshold
        boolean is_active
    }
    CATEGORIES ||--o{ PRODUCTS : "contains"

    %% Order Service Schema (order_db)
    ORDERS {
        uuid id PK
        string order_number UK
        uuid user_id
        string status "PENDING | CONFIRMED | CANCELLED | FAILED"
        decimal total_amount
        string currency
        jsonb shipping_address
    }
    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        uuid product_id
        string product_name
        decimal unit_price
        int quantity
        decimal subtotal
    }
    ORDERS ||--o{ ORDER_ITEMS : "includes"

    %% API Management Schema (api_management_db)
    SERVICES {
        uuid id PK
        string name
        string slug UK
        string base_url
        string status
    }
    GATEWAY_ROUTES {
        uuid id PK
        uuid service_id FK
        string name
        string path_pattern
        string method
        string target_url
        string auth_type "JWT | API_KEY | NONE"
        int timeout_ms
        int retry_count
        boolean enabled
    }
    RATE_LIMIT_POLICIES {
        uuid id PK
        string name
        string dimension "IP | API_KEY | USER | ROUTE | GLOBAL"
        int limit_count
        int window_seconds
        int burst_limit
        boolean enabled
    }
    API_KEYS {
        uuid id PK
        string name
        string key_hash UK
        string key_prefix
        uuid owner_id
        string_array scopes
        boolean is_active
        timestamptz expires_at
    }
    SERVICES ||--o{ GATEWAY_ROUTES : "exposes"
```

---

## 🔐 Security & Cryptography

1. **Zero Raw Secret Persistence**:
   - API Keys are generated with format `ag_live_<random_bytes>`.
   - The gateway stores only the **SHA-256 cryptographic hash** (`key_hash`) and a masked prefix (`ag_live_abcd...`). Plaintext keys are returned strictly once upon generation.
2. **Dual-Mode Ingress Authentication**:
   - **JWT Tokens**: Standard asymmetric/symmetric HMAC verification with sub claims and expiration checks.
   - **API Keys**: SHA-256 hash lookup with active status validation and permission scope checks.
3. **Defense-in-Depth Account Security**:
   - Passwords hashed with **Bcrypt** (salt rounds = 10).
   - Rate-limited login with exponential lockouts (5 failed attempts ➔ 15m account lock).
   - Time-based One-Time Password (**TOTP**) 2FA support with single-use backup recovery codes.
4. **Resilient Circuit Breaking (`ResilientHttpClient`)**:
   - Microservices prevent cascading failures through a 3-state circuit breaker (`CLOSED` ➔ `OPEN` ➔ `HALF_OPEN`) with configurable failure thresholds and retry backoffs.
5. **Static Application Security Testing (SAST)**:
   - Automated detection of dangerous patterns: dynamic `eval()`, string-concatenated SQL queries, disabled TLS (`rejectUnauthorized: false`), and command injection in `packages/cli`.

---

## 🛡️ Static Analysis & Quality Gate CLI (`@apiguard/cli`)

APIGuard includes a built-in static analysis and security quality gate CLI packaged under `packages/cli`:

```bash
# Initialize configuration and install Git pre-commit hook
node packages/cli/dist/bin.js init

# Scan staged or targeted repository files
node packages/cli/dist/bin.js scan --staged

# Evaluate findings against configured severity thresholds
node packages/cli/dist/bin.js gate
```

### Configurable Thresholds (`.apiguardrc.yaml`)
```yaml
quality_gate:
  critical: 0     # 0 tolerance for CRITICAL findings (e.g. eval, command injection)
  high: 0         # 0 tolerance for HIGH findings (e.g. SQL injection, leaked secrets)
  medium: 10      # Max 10 MEDIUM findings permitted
  low: -1         # Unlimited low findings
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

## 🔌 API Documentation & OpenAPI Catalog

Every microservice exposes an interactive **Swagger UI** and raw **OpenAPI 3.0 JSON** specification:

| Service | Swagger UI URL | Raw OpenAPI JSON | Port | Scope |
| :--- | :--- | :--- | :--- | :--- |
| 🌐 **Unified API Gateway Catalog** | **[http://localhost:3000/docs](http://localhost:3000/docs)** | `http://localhost:3000/api/catalog/openapi.json` | `3000` | **Aggregated single pane for ALL platform APIs** |
| 👤 **User Service API** | **[http://localhost:3001/docs](http://localhost:3001/docs)** | `http://localhost:3001/openapi.json` | `3001` | Auth, JWT tokens, 2FA, User profile management |
| 📦 **Product Service API** | **[http://localhost:3002/docs](http://localhost:3002/docs)** | `http://localhost:3002/openapi.json` | `3002` | Products, Categories, Atomic Inventory stock |
| 🛒 **Order Service API** | **[http://localhost:3003/docs](http://localhost:3003/docs)** | `http://localhost:3003/openapi.json` | `3003` | Orders, Saga fulfillment, Status audit history |
| ⚙️ **API Management Service** | **[http://localhost:3004/docs](http://localhost:3004/docs)** | `http://localhost:3004/openapi.json` | `3004` | Service registry, Routes, Policies, API keys |

### Core API Endpoints Reference Table

| Method | Endpoint | Description | Auth Required | Service |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Register new user account | None | User Service |
| `POST` | `/api/v1/auth/login` | User login (returns JWT access & refresh tokens) | None | User Service |
| `POST` | `/api/v1/auth/refresh` | Rotate access & refresh token pair | None (Refresh Token) | User Service |
| `POST` | `/api/v1/auth/logout` | Revoke session and invalidate tokens | JWT Bearer | User Service |
| `POST` | `/api/v1/auth/forgot-password` | Request password reset token via email | None | User Service |
| `POST` | `/api/v1/auth/reset-password` | Reset password using valid reset token | None | User Service |
| `POST` | `/api/v1/auth/verify-email` | Verify email address with verification token | None | User Service |
| `GET` | `/api/v1/users/me` | Fetch authenticated user profile & roles | JWT Bearer | User Service |
| `PATCH` | `/api/v1/users/me` | Update profile information | JWT Bearer | User Service |
| `POST` | `/api/v1/users/me/2fa/setup` | Generate TOTP 2FA secret & QR data | JWT Bearer | User Service |
| `POST` | `/api/v1/users/me/2fa/verify` | Verify TOTP token and enable 2FA | JWT Bearer | User Service |
| `GET` | `/api/v1/users/me/sessions` | List active user sessions | JWT Bearer | User Service |
| `DELETE` | `/api/v1/users/me/sessions/:id` | Revoke specific session | JWT Bearer | User Service |
| `GET` | `/api/v1/admin/users` | List paginated users with search & filters | JWT (Admin/Operator) | User Service |
| `PATCH` | `/api/v1/admin/users/:id/role` | Modify assigned user role | JWT (Admin) | User Service |
| `PATCH` | `/api/v1/admin/users/:id/status`| Modify user status (`active`, `suspended`, etc.) | JWT (Admin) | User Service |
| `POST` | `/api/v1/admin/users/:id/unlock`| Unlock locked user account | JWT (Admin) | User Service |
| `GET` | `/api/v1/products` | List products with pagination & search | None | Product Service |
| `GET` | `/api/v1/products/:id` | Retrieve product details | None | Product Service |
| `POST` | `/api/v1/products` | Create new catalog product | JWT / API Key | Product Service |
| `GET` | `/api/v1/inventory/:productId` | Check real-time stock & reserved count | None | Product Service |
| `POST` | `/api/v1/orders` | Place new order & trigger RabbitMQ Saga | JWT / API Key | Order Service |
| `GET` | `/api/v1/orders` | List orders with pagination & status filters | JWT / API Key | Order Service |
| `GET` | `/api/v1/orders/:id` | Retrieve order details & status history | JWT / API Key | Order Service |
| `GET` | `/api/v1/services` | List registered microservices | JWT / API Key | API Mgmt Service |
| `GET` | `/api/v1/routes` | List dynamic gateway ingress routes | JWT / API Key | API Mgmt Service |
| `POST` | `/api/v1/routes` | Create new route (syncs via Redis Pub/Sub) | JWT / API Key | API Mgmt Service |
| `GET` | `/api/v1/rate-limits` | List multi-dimensional rate limit policies | JWT / API Key | API Mgmt Service |
| `POST` | `/api/v1/api-keys` | Generate new SHA-256 API Key | JWT / API Key | API Mgmt Service |
| `POST` | `/api/v1/apis/diff` | Compare two OpenAPI schemas for breaking changes | JWT / API Key | API Mgmt Service |
| `GET` | `/api/v1/settings` | Fetch 7-tab gateway configuration | JWT (Admin) | API Mgmt Service |

---

## 🖥️ React Admin Dashboard

The **Admin Dashboard** (`apps/admin-dashboard` on port `:5173`) provides an operational control panel:

- **Unified Navigation & Role Guards**: Protected routes enforced by `RoleRoute` component supporting `admin`, `operator`, and `auditor` permission levels.
- **Auto-Refreshing Token Interceptor**: Axios client automatically handles transparent access token renewal via `/auth/refresh` on 401 responses.
- **Interactive Try-It-Out API Drawer**: Test live gateway routes directly from the UI with custom headers and formatted payload displays.
- **Secret-Revealed-Once Modal**: Cryptographically provisions API keys, displaying the plaintext secret key strictly once upon creation.
- **Incident & Health Gauges**: Real-time service status, latency percentiles, active route counts, and one-click incident acknowledge/resolve workflows.

---

## 📁 Repository Structure

```text
apiguard/
├── .apiguardrc.yaml                 # Static analysis & Quality Gate thresholds configuration
├── .github/
│   └── workflows/
│       └── ci.yml                   # GitHub Actions CI/CD Pipeline (4 Parallel Matrix Jobs)
├── docker-compose.yml               # Backing infrastructure (Postgres, Redis, RabbitMQ, Prometheus, etc.)
├── package.json                     # Monorepo root configuration (Turbo, pnpm scripts)
├── pnpm-workspace.yaml              # Monorepo workspace definition
│
├── apps/
│   ├── admin-dashboard/             # React 19 + Vite 8 Admin Dashboard (:5173)
│   │   ├── src/
│   │   │   ├── api/                 # API client services (auth, users, routes, rate-limits, settings)
│   │   │   ├── app/                 # Router, RoleRoute guard, AppShell layout
│   │   │   ├── components/          # Reusable UI (CustomSelect, Modal, CommandPalette, TopHeader)
│   │   │   └── features/            # 14 Feature screens (users, routes, rate-limits, analytics, etc.)
│   │
│   └── api-gateway/                 # NestJS 11 Edge API Gateway (:3000)
│       └── src/
│           ├── authentication/      # JWT, API Key, and Unified Ingress guards
│           ├── authorization/       # Scopes & RBAC evaluators
│           ├── catalog/             # Swagger UI aggregator & /api/catalog/openapi.json
│           ├── proxy/               # Dynamic reverse proxy service & DynamicRouteRegistry
│           └── rate-limit/          # Redis sliding-window Lua rate limiter
│
├── services/
│   ├── user-service/                # Identity & User Management (:3001 | user_db)
│   │   ├── migrations/              # SQL migrations 001-005 (auth, sessions, 2FA, admin)
│   │   └── src/services/            # AuthService, UserService, AdminUserService, EmailService
│   │
│   ├── product-service/             # Catalog & Atomic Inventory (:3002 | product_db)
│   │   ├── migrations/              # SQL migrations 001-002 (categories, products, inventory)
│   │   ├── src/controllers/         # Product, Category, Inventory controllers
│   │   └── src/events/              # RabbitMQ consumer for order.created (Pessimistic locking)
│   │
│   ├── order-service/               # Order Processing & Saga Orchestrator (:3003 | order_db)
│   │   ├── migrations/              # SQL migrations 001-002 (orders, order items, audit)
│   │   ├── src/clients/             # ResilientHttpClient for User & Product verification
│   │   └── src/events/              # Saga publisher & consumer for inventory events
│   │
│   └── api-management-service/      # Service & API Registry (:3004 | api_management_db)
│       ├── migrations/              # SQL migrations 001-004 (services, apis, routes, policies, settings)
│       └── src/controllers/         # Routes, Policies, Consumers, SchemaDiff, Settings controllers
│
├── packages/
│   ├── cli/                         # @apiguard/cli static analysis engine (TS, ESLint, Semgrep, Gitleaks)
│   ├── shared-config/               # Typed environment variable loaders (Zod schemas)
│   ├── shared-events/               # RabbitMQ publisher/consumer abstractions & event contracts
│   ├── shared-logger/               # Structured JSON Winston logger with Loki integration
│   ├── shared-observability/        # Prometheus metrics interceptor & /metrics exporter
│   ├── shared-types/                # Shared DTOs, entities, enums, finding models
│   └── shared-utils/                # ResilientHttpClient, circuit breaker, crypto utilities, response envelopes
│
└── tests/
    ├── cli/                         # Jest test suite for CLI scanners, quality gate, and config
    └── database-isolation.spec.ts   # Automated physical PostgreSQL database isolation test suite
```

---

## 🧪 Testing & Verification

APIGuard includes unit tests, integration tests, CLI scanner tests, and automated database boundary verification:

### 1. Execute All Monorepo Test Suites
```bash
# Runs all Jest test suites across apps, services, and shared packages via Turborepo
pnpm test
```

### 2. Verify Strict Database-per-Service Isolation
```bash
# Validates that cross-database connections are physically rejected by PostgreSQL
pnpm test:isolation
```

### 3. Run Static Analysis & Quality Gate Check
```bash
# Run multi-scanner security analysis across the codebase
node packages/cli/dist/bin.js scan --staged=false

# Evaluate quality gate pass/fail criteria
node packages/cli/dist/bin.js gate --staged=false
```

### 4. Continuous Integration Pipeline ([`.github/workflows/ci.yml`](.github/workflows/ci.yml))
The automated GitHub Actions workflow executes 4 parallel matrix jobs on every pull request:
1. **`quality-gate`**: Typecheck, ESLint, Prettier, and `@apiguard/cli gate`.
2. **`unit-tests`**: Runs monorepo Jest suites.
3. **`database-isolation`**: Boots an isolated `postgres:16` container and runs `pnpm test:isolation`.
4. **`build-verification`**: Verifies production compilation across all 4 microservices, Gateway, and Dashboard.

---

## 📸 Screenshots & Visual Tour

> 📸 *Add live application screenshots below after launching the services:*

| Module | Description | Screenshot Placeholder |
| :--- | :--- | :--- |
| **System Overview** | Platform health KPIs, active service cards, and 24h traffic graph | `> 📸 Add Overview Dashboard screenshot here` |
| **Admin User Management** | Paginated user table, role editor drawer, and account unlock modal | `> 📸 Add Admin Users Management screenshot here` |
| **Dynamic Routes Table** | Ingress route configuration, upstream URL rewrite, and HTTP test probe | `> 📸 Add Dynamic Routes screen screenshot here` |
| **Rate Limiting Policies** | Distributed sliding-window policy editor and violation feed | `> 📸 Add Rate Limits screen screenshot here` |
| **OpenAPI Schema Diff** | Semantic comparison engine highlighting breaking changes | `> 📸 Add Schema Diff Explorer screenshot here` |
| **API Keys & Cryptography** | Secret-revealed-once modal and SHA-256 masked key registry | `> 📸 Add API Keys screen screenshot here` |
| **Unified Swagger UI** | Aggregated interactive documentation at `/docs` | `> 📸 Add Unified Swagger UI screenshot here` |

---

## ⚙️ Local Development Setup

### Prerequisites
- **Node.js**: `>= 20.0.0`
- **pnpm**: `>= 10.0.0` or `11.x` (`npm install -g pnpm`)
- **Docker & Docker Desktop**: Running and healthy

---

### Step 1: Clone Repository & Configure Environment
```bash
# Clone the repository
git clone https://github.com/psingh1403/apiguard.git
cd apiguard

# Copy example environment configuration
cp .env.example .env
```

---

### Step 2: Start Backing Infrastructure Containers
Launch PostgreSQL, Redis, RabbitMQ, Prometheus, Grafana, Loki, PgWeb, and Adminer:
```bash
docker compose up -d
```
> Verify all containers are healthy with `docker compose ps`.

---

### Step 3: Install Dependencies & Compile Monorepo
```bash
pnpm install
pnpm build
```

---

### Step 4: Run Database Migrations & Seed Data
Initialize schemas and default test data across all 4 independent databases:
```bash
# 1. User Service Database (user_db)
pnpm --filter user-service db:migrate && pnpm --filter user-service db:seed

# 2. Product Service Database (product_db)
pnpm --filter product-service db:migrate && pnpm --filter product-service db:seed

# 3. Order Service Database (order_db)
pnpm --filter order-service db:migrate && pnpm --filter order-service db:seed

# 4. API Management Database (api_management_db)
pnpm --filter api-management-service db:migrate && pnpm --filter api-management-service db:seed
```

---

### Step 5: Start All Applications & Microservices
Launch the API Gateway, all 4 microservices, and the React Admin Dashboard concurrently:
```bash
pnpm dev
```

The services will become available at:
- **Admin Dashboard**: [http://localhost:5173](http://localhost:5173)
- **API Gateway**: [http://localhost:3000](http://localhost:3000)
- **Unified Swagger Catalog**: [http://localhost:3000/docs](http://localhost:3000/docs)

---

### Pre-Seeded Development Credentials

| Role / Entity | Email / Key | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **Admin User** | `admin@apiguard.dev` | `Admin123!` | Full platform administration |
| **Operator User** | `operator@apiguard.dev` | `Operator123!` | Routes, rate limits, alerts management |
| **Developer User** | `developer@apiguard.dev`| `Password123!` | Standard API consumer |
| **Master API Key** | `ag_live_dev_master_key_1234567890abcdef` | N/A | Full API access via `X-API-Key` header |

---

## 🐳 Docker Infrastructure

| Container Name | Image | Port | Description |
| :--- | :--- | :--- | :--- |
| `apiguard-postgres` | `postgres:16-alpine` | `5432` | Relational database cluster hosting `user_db`, `product_db`, `order_db`, `api_management_db` |
| `apiguard-redis` | `redis:7-alpine` | `6379` | Sliding-window rate limiter & Pub/Sub event bus |
| `apiguard-rabbitmq` | `rabbitmq:3-management-alpine` | `5672`, `15672` | Domain event message broker & web management UI |
| `apiguard-prometheus` | `prom/prometheus:latest` | `9090` | Time-series telemetry metrics scraper |
| `apiguard-grafana` | `grafana/grafana:latest` | `3005` | Telemetry dashboards & visualization |
| `apiguard-loki` | `grafana/loki:latest` | `3100` | Centralized log ingestion |
| `apiguard-pgweb` | `sosedoff/pgweb:latest` | `8081` | Single-click lightweight database table browser |
| `apiguard-adminer` | `adminer:latest` | `8080` | Multi-database management GUI |

---

## 🧠 Engineering Decisions & Architectural Trade-offs

### 1. Why Strict Database-per-Service?
* **Trade-off**: Requires inter-service HTTP calls or messaging instead of simple SQL `JOIN`s.
* **Decision**: Enforcing database boundaries at the PostgreSQL permission layer guarantees true decoupling. Teams can refactor, optimize, or migrate individual schemas without risking cross-service outages.

### 2. Why Pessimistic Locking (`SELECT FOR UPDATE`) for Inventory?
* **Trade-off**: Slightly increases database row lock duration during checkout transactions.
* **Decision**: In e-commerce and fintech contexts, inventory overselling or double-allocation under high concurrency is unacceptable. Pessimistic row locking ensures strict serializability on stock decrements.

### 3. Why Hybrid Communication (Sync REST + Async Saga)?
* **Trade-off**: Introduces eventual consistency for order completion status.
* **Decision**: Pre-validating user accounts and price snapshots synchronously provides immediate feedback to the client, while delegating inventory reservation and status confirmation to an asynchronous RabbitMQ Saga keeps checkout throughput resilient during spikes.

### 4. Why Redis Sliding-Window Rate Limiting?
* **Trade-off**: Requires network roundtrip to Redis on incoming gateway requests.
* **Decision**: Fixed-window rate limiters permit 2x traffic bursts at window boundaries. The sliding-window Lua multi-counter guarantees smooth traffic shaping and prevents denial-of-service spikes.

### 5. Why Custom Static Analysis & Quality Gate CLI (`@apiguard/cli`)?
* **Trade-off**: Requires maintaining internal scanner wrappers and AST parsing rules.
* **Decision**: Bundling SAST rules, secret detection (OpenAI keys, database credentials), and TypeScript diagnostics into a unified zero-dependency CLI allows enforcing quality gates both locally via Git pre-commit hooks and globally in CI/CD.

---

## 📈 Scalability Considerations

### Implemented Architecture
- **Stateless Services**: API Gateway and microservices are completely stateless; sessions and rate limits reside in Redis/PostgreSQL.
- **Connection Pooling**: PostgreSQL connection pools configured with scoped concurrency limits per microservice.
- **Fail-Open Strategy**: Rate limiters fail open if Redis is temporarily unreachable, prioritizing system availability.

### Potential Production Enhancements
- **Horizontal Gateway Scaling**: Deploy multiple gateway instances behind an AWS ALB or Nginx ingress.
- **Read Replicas**: Configure PostgreSQL streaming replication for high-volume product catalog reads.
- **Distributed Tracing**: Export OpenTelemetry spans to Jaeger or Tempo for end-to-end trace visualization.
- **Kubernetes Ingress**: Package microservices into Helm charts with Horizontal Pod Autoscaling (HPA) based on Prometheus CPU/memory metrics.

---

## ⚠️ Known Limitations & Boundaries

- **Single PostgreSQL Cluster**: The 4 databases run inside a single PostgreSQL instance for development simplicity rather than 4 physically separate database clusters.
- **Email Delivery Fallback**: When SMTP or SendGrid credentials are not supplied, transactional emails fall back to structured console logging.
- **In-Memory Dynamic Routes Cache**: The Gateway caches routes in memory; Redis Pub/Sub invalidation is required across instances when scaling to multiple gateway nodes.

---

## 🗺️ Project Roadmap

### ✅ Completed
- [x] Strict physical database-per-service architecture with automated isolation tests.
- [x] Dynamic reverse proxying with in-memory longest-prefix route resolution.
- [x] Redis Lua sliding-window rate limiting with standard RFC headers.
- [x] Dual-mode ingress authentication (JWT Bearer tokens + SHA-256 API keys).
- [x] Asynchronous event-driven Saga orchestration over RabbitMQ for checkout fulfillment.
- [x] Multi-provider transactional email engine (SMTP + SendGrid v3).
- [x] Account Security Center with TOTP 2FA, session revocation, and audit logs.
- [x] Standalone Static Analysis & Quality Gate CLI (`@apiguard/cli`) with 6 scanning engines.
- [x] Multi-stage GitHub Actions CI/CD pipeline with live PostgreSQL database isolation matrix.
- [x] React 19 Admin Control Panel with 14 management and observability modules.
- [x] Semantic OpenAPI Schema Diff engine (breaking vs. non-breaking detection).

### 🚧 Planned
- [ ] Distributed OpenTelemetry trace export to Grafana Tempo.
- [ ] Kafka event streaming support as an alternative to RabbitMQ.
- [ ] AI-assisted log anomaly detection and natural language query generation.
- [ ] Kubernetes Helm charts with automated HPA policies.

---

## 💼 What This Project Demonstrates

### Full Stack Engineering
- **Frontend**: Scalable React 19 architecture, Vite build optimization, dark-mode design system with TailwindCSS v4, TanStack Query, React Hook Form, and Zod schema validation.
- **Backend**: Microservices design using NestJS 11, custom middleware/interceptors, DTO validation, and resilient HTTP client patterns with circuit breakers.
- **Database**: Advanced relational schema design, row-level locking (`SELECT FOR UPDATE`), multi-database security isolation, and automated migration lifecycles.

### Distributed Systems & Security
- **Event-Driven Architecture**: Topic exchanges, consumer queues, domain event contracts, and Saga pattern compensation workflows.
- **Cryptography & Application Security**: Zero raw secret persistence, SHA-256 key hashing, Bcrypt salts, TOTP 2FA, and pre-commit SAST security scanning.
- **Edge Governance**: Distributed rate limiting, dynamic route compilation, and unified API catalog aggregation.

### DevOps & Infrastructure
- **Container Orchestration**: Multi-container Docker Compose infrastructure with health checks and volume persistence.
- **CI/CD Quality Gates**: Automated multi-job GitHub Actions pipelines verifying type safety, linting, SAST rules, unit tests, database isolation, and build integrity.

---

## 📄 License

Distributed under the **ISC License**. See [`package.json`](package.json) for details.

---

## 👨‍💻 Author

**Pushpendra Singh**  
- **GitHub**: [@psingh1403](https://github.com/psingh1403)  
- **Repository**: [psingh1403/apiguard](https://github.com/psingh1403/apiguard)