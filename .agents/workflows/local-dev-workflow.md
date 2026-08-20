# Local Development Workflow

## 1. Prerequisites
- Docker & Docker Compose
- Node.js >= 20
- pnpm >= 9

## 2. Infrastructure Setup
Start all backing services in background:
```bash
docker compose up -d postgres redis rabbitmq prometheus grafana loki
```
Verify health:
```bash
docker compose ps
```

## 3. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

## 4. Install Dependencies
```bash
pnpm install
```

## 5. Launch Full Platform in Watch Mode
```bash
pnpm dev
```
This runs `turbo dev` across:
- `apps/api-gateway` (Port 3000)
- `services/user-service` (Port 3001)
- `services/product-service` (Port 3002)
- `services/order-service` (Port 3003)
- `apps/admin-dashboard` (Port 5173)

## 6. Access Endpoints
- **API Gateway**: http://localhost:3000
- **Admin Dashboard**: http://localhost:5173
- **Grafana**: http://localhost:3005 (admin/admin)
- **Prometheus**: http://localhost:9090
- **RabbitMQ Management**: http://localhost:15672 (guest/guest)
