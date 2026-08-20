---
name: add-microservice
description: Standardized procedure to onboard a new microservice into the APIGuard monorepo.
---

# Add Microservice Skill

Use this skill when adding a new backend microservice (e.g. `payment-service`, `inventory-service`).

## Procedure
1. Create directory under `services/<service-name>`.
2. Configure `package.json` extending root dependencies and referencing `@apiguard/shared-*` packages.
3. Configure `tsconfig.json` extending `../../tsconfig.base.json`.
4. Implement standard NestJS modules:
   - Expose `GET /health` with memory, database, and dependency status checks.
   - Expose `GET /metrics` for Prometheus scraping.
5. Add port assignment to `.env.example` and `infrastructure/prometheus/prometheus.yml`.
6. Register the route prefix in API Gateway dynamic routing configuration.
7. Run `pnpm build` and verify end-to-end routing through Gateway.
