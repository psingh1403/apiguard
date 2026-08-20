---
description: Core architectural rules and separation of concerns for APIGuard.
always_on: true
---

# APIGuard Architectural Invariants

1. **Strict Gateway / Service Boundary**:
   - `apps/api-gateway` MUST NOT contain domain business logic. It is exclusively an intelligent control plane: routing, rate-limiting, authentication/authorization validation, resilience (circuit breaking, retries, timeouts), and telemetry context injection.
   - `services/*` MUST manage their own domain data and business workflows independently.

2. **Shared Package Discipline**:
   - `packages/*` are strictly for shared infrastructure, contracts, types, logger, and telemetry utilities.
   - DO NOT place domain-specific logic or database entities for a single service into `packages/*`.

3. **Stateless Gateway with Shared Distributed State**:
   - Gateway instances MUST remain stateless.
   - All distributed rate limiting, burst counters, and temporary session state MUST be stored in Redis.
   - All persistent configurations (Routes, Services, API Keys, Policies) MUST reside in PostgreSQL.

4. **Dynamic Route Invalidation**:
   - Route changes made through the Admin API must be synchronized across all Gateway instances using Redis Pub/Sub invalidation events.
