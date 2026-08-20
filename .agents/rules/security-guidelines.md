---
description: Security guidelines and credential handling rules for APIGuard.
always_on: true
---

# APIGuard Security Guidelines

1. **Zero Secret Leakage**:
   - NEVER commit `.env` files, production credentials, or private keys.
   - NEVER log JWT tokens, passwords, database passwords, or raw API keys.
   - The logger in `packages/shared-logger` must automatically redact sensitive keys (`password`, `token`, `secret`, `authorization`, `x-api-key`).

2. **API Key Security**:
   - Raw API keys must only be shown ONCE upon generation.
   - Only cryptographic hashes (SHA-256 / bcrypt) of API keys may be stored in PostgreSQL.
   - Gateway must hash incoming `X-API-Key` headers before database/cache lookups.

3. **JWT & Identity Propagation**:
   - Gateway verifies JWT signature and expiration.
   - Upon successful verification, Gateway injects sanitized `X-User-Id`, `X-User-Email`, and `X-User-Role` headers into upstream requests.
   - Downstream services trust these sanitized headers when requests originate from the internal network/gateway.

4. **Rate Limit Breach Enforcement**:
   - Gateway must terminate requests that exceed rate limits immediately with HTTP 429 and RFC rate-limit headers without forwarding traffic downstream.
