# APIGuard - PostgreSQL Database

This directory contains the schema definitions, seed data, and configuration for APIGuard's PostgreSQL database.

---

## 🚀 Instant Table Viewing

When you start the containers via Docker Compose:
```bash
docker compose up -d
```

You have multiple ways to view and interact with the database tables directly:

### 1. Web UI - pgweb (Instant Zero-Login Browser Viewer)
- **URL**: [http://localhost:8081](http://localhost:8081)
- **Login**: Pre-configured! Opens directly to the `apiguard` database.
- **Features**:
  - Browse all tables, rows, column schemas, foreign keys, and indexes.
  - Interactive SQL query runner with syntax highlighting and export (CSV, JSON).

### 2. Web UI - Adminer (Full Database Administration)
- **URL**: [http://localhost:8080](http://localhost:8080)
- **System**: PostgreSQL
- **Server**: `postgres`
- **Username**: `postgres`
- **Password**: `postgres`
- **Database**: `apiguard`

---

## 💻 Direct Connection (Desktop Clients / IDEs)

You can connect directly with **DBeaver**, **TablePlus**, **DataGrip**, **pgAdmin**, or **VS Code Database Extensions**:

| Parameter | Value |
| :--- | :--- |
| **Host** | `localhost` |
| **Port** | `5432` |
| **Database** | `apiguard` |
| **Username** | `postgres` |
| **Password** | `postgres` |
| **Connection URL** | `postgresql://postgres:postgres@localhost:5432/apiguard?schema=public` |

---

## 🛠️ CLI Access (psql)

To open an interactive `psql` session inside the running container:
```bash
docker exec -it apiguard-postgres psql -U postgres -d apiguard
```

Quick `psql` commands:
- `\dt` — List all tables
- `\d <table_name>` — Describe table schema & columns
- `SELECT * FROM users;` — View table contents
- `\q` — Exit

---

## 📊 Database Tables Overview

| Table | Description |
| :--- | :--- |
| `users` | System users, roles (`admin`, `operator`, `developer`, `user`), and credentials |
| `services` | Registry of registered downstream microservices |
| `rate_limit_policies` | IP, User, and API Key rate limit rules & burst allowances |
| `routes` | Dynamic API Gateway routing rules, auth requirements, and policies |
| `consumers` | API consumers, API keys, quota tiers (`FREE`, `PRO`, `ENTERPRISE`), and usage |
| `products` | Product inventory catalog |
| `orders` | Customer orders, total amounts, and lifecycle statuses |
| `order_items` | Individual line items per order linked to products |
| `security_events` | Gateway security audit log (rate limit violations, auth rejections, circuit breaks) |

---

## 🔄 Re-initializing Schema & Seeds

If you ever want to reset the database and re-apply fresh schemas and seed data:
```bash
# Stop and remove volumes
docker compose down -v

# Start fresh (init scripts in database/init will automatically run)
docker compose up -d postgres pgweb adminer
```
