# APIGuard — Complete Run & Swagger Documentation Guide

This guide provides step-by-step instructions on how to start the APIGuard platform, run database migrations, execute all microservices, and access the interactive **Swagger / OpenAPI Documentation** for every service.

---

## 📋 Table of Contents
1. [Prerequisites](#-1-prerequisites)
2. [Quickstart in 4 Steps](#-2-quickstart-in-4-steps)
3. [Swagger Documentation URLs](#-3-swagger-documentation-urls)
4. [How to Authenticate & Test in Swagger UI](#-4-how-to-authenticate--test-in-swagger-ui)
5. [React Admin Dashboard & Try-It-Out Runner](#-5-react-admin-dashboard--try-it-out-runner)
6. [Database Management & Observability Tools](#-6-database-management--observability-tools)
7. [Automated Verification & Troubleshooting](#-7-automated-verification--troubleshooting)

---

## 🛠️ 1. Prerequisites

Make sure you have the following installed on your machine:
- **Node.js**: `>= 20.0.0`
- **pnpm**: `>= 9.0.0` (Install via `npm install -g pnpm` if needed)
- **Docker & Docker Desktop**: Running and healthy

---

## ⚡ 2. Quickstart in 4 Steps

### Step 1: Start Infrastructure Containers
Open a terminal in the project root (`c:\pushpendra\apiguard`) and launch all backing infrastructure (PostgreSQL, Redis, RabbitMQ, Prometheus, Grafana, Loki, PgWeb, Adminer):
```bash
docker compose up -d
```
> Verify all containers are running with `docker compose ps`.

---

### Step 2: Install Dependencies & Build Workspace
```bash
pnpm install
pnpm build
```

---

### Step 3: Run Database Migrations & Seed Data
APIGuard implements a strict **Database-per-Service** architecture with 4 independent databases. Initialize schemas and default test data across all databases:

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

### Step 4: Start All Services
Launch the API Gateway, all 4 microservices, and the React Admin Dashboard concurrently:
```bash
pnpm dev
```

> **Optional**: To run individual services in dedicated terminal windows:
> ```bash
> # API Gateway (:3000)
> pnpm --filter api-gateway start:dev
>
> # User Service (:3001)
> pnpm --filter user-service start:dev
>
> # Product Service (:3002)
> pnpm --filter product-service start:dev
>
> # Order Service (:3003)
> pnpm --filter order-service start:dev
>
> # API Management Service (:3004)
> pnpm --filter api-management-service start:dev
>
> # React Admin Dashboard (:5173)
> pnpm --filter admin-dashboard dev
> ```

---

## 📖 3. Swagger Documentation URLs

Once the services are running, open your browser to access the live interactive Swagger UIs:

| Service | Swagger UI URL | Raw OpenAPI JSON | Port | Primary Scope |
| :--- | :--- | :--- | :--- | :--- |
| 🌐 **Unified API Gateway Catalog** | **[http://localhost:3000/docs](http://localhost:3000/docs)** | `http://localhost:3000/api/catalog/openapi.json` | `3000` | **Aggregated single pane for ALL platform APIs** |
| 👤 **User Service API** | **[http://localhost:3001/docs](http://localhost:3001/docs)** | `http://localhost:3001/openapi.json` | `3001` | Auth, JWT tokens, User profile management |
| 📦 **Product Service API** | **[http://localhost:3002/docs](http://localhost:3002/docs)** | `http://localhost:3002/openapi.json` | `3002` | Products, Categories, Atomic Inventory stock |
| 🛒 **Order Service API** | **[http://localhost:3003/docs](http://localhost:3003/docs)** | `http://localhost:3003/openapi.json` | `3003` | Orders, Saga fulfillment, Status audit history |
| ⚙️ **API Management Service** | **[http://localhost:3004/docs](http://localhost:3004/docs)** | `http://localhost:3004/openapi.json` | `3004` | Service registry, API catalog, API keys, Versions |

---

## 🔑 4. How to Authenticate & Test in Swagger UI

Endpoints in Swagger UI that require authorization have a lock icon. You can authenticate using either **API Key** or **JWT Bearer Token**:

### Option A: Authenticate with API Key (Recommended)
1. Click the green **Authorize 🔓** button at the top right of the Swagger UI page.
2. In the **`api-key (apiKey)`** section, enter the pre-seeded master API key:
   ```text
   ag_live_dev_master_key_1234567890abcdef
   ```
3. Click **Authorize** and then **Close**.
4. You can now execute any protected endpoint using the **Try it out** button!

---

### Option B: Authenticate with JWT Bearer Token
1. In Swagger UI (Gateway `:3000` or User Service `:3001`), expand **`POST /api/v1/auth/login`**.
2. Click **Try it out** and execute with pre-seeded credentials:
   ```json
   {
     "email": "developer@apiguard.dev",
     "password": "Password123!"
   }
   ```
3. Copy the `accessToken` from the response JSON.
4. Click the green **Authorize 🔓** button, paste the token into the **`bearer (http, Bearer)`** field, and click **Authorize**.

---

## 🖥️ 5. React Admin Dashboard & Try-It-Out Runner

The React Admin Dashboard includes dedicated views for the API Catalog and API Key management:

- **Dashboard URL**: **[http://localhost:5173](http://localhost:5173)**
- **API Catalog (`/apis`)**:
  - Browse all registered APIs and their backing services.
  - View real-time status badges (`ACTIVE`, `DRAFT`, `DEPRECATED`).
  - Open the **Try-It-Out Explorer Drawer** to execute live test requests with custom headers and payload formatting directly in the UI.
  - Direct one-click launcher for the Unified Swagger UI.
- **Service Registry (`/services`)**:
  - Live health indicators, average latency, uptime percentage, and active routes per microservice node.
- **Security & API Keys (`/security`)**:
  - Provision new SHA-256 secure API keys.
  - View masked key prefixes.
  - Copy secret key on generation via the **Secret-Revealed-Once** modal.
  - Rotate or revoke existing API keys with instant enforcement.
  - View the platform **RBAC Permissions Matrix**.

---

## 🗄️ 6. Database Management & Observability Tools

| Tool | URL | Credentials / Notes |
| :--- | :--- | :--- |
| **PgWeb** (PostgreSQL Table Viewer) | **[http://localhost:8081](http://localhost:8081)** | Zero-login direct table explorer |
| **Adminer** (Multi-Database Admin) | **[http://localhost:8080](http://localhost:8080)** | Connect with `postgres` / `postgres` or service roles |
| **RabbitMQ Management** | **[http://localhost:15672](http://localhost:15672)** | `guest` / `guest` |
| **Prometheus** (Metrics Explorer) | **[http://localhost:9090](http://localhost:9090)** | Scrapes `/metrics` from all services |
| **Grafana** (Dashboards) | **[http://localhost:3005](http://localhost:3005)** | `admin` / `admin` |

---

## 🧪 7. Automated Verification & Troubleshooting

### Run Security & Database Isolation Tests
Verify that all 4 databases (`user_db`, `product_db`, `order_db`, `api_management_db`) strictly deny cross-service connections:
```bash
pnpm test:isolation
```

### Run Monorepo Unit & Integration Tests
```bash
pnpm test
```

### Check Service Health Probes
```bash
# Gateway Liveness & Readiness
curl http://localhost:3000/health
curl http://localhost:3000/health/ready

# API Management Service Health
curl http://localhost:3004/health
curl http://localhost:3004/health/ready
```
