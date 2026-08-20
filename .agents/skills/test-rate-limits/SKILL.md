---
name: test-rate-limits
description: Runbook for validating distributed Redis rate limits across IP, User, and API Key dimensions.
---

# Test Rate Limits Skill

Use this skill to verify distributed rate limiting behavior and HTTP 429 status code emission.

## Dimensions to Validate
1. **IP-Based**: Test unauthenticated endpoint from single IP client.
2. **User-Based**: Test authenticated endpoint with specific `sub` JWT claim.
3. **API Key Tier**: Test with Free (`100 req/min`) vs Pro (`1000 req/min`) API keys.
4. **Route-Specific**: Test strict limits on sensitive endpoints (e.g. `POST /api/auth/login`).

## Assertions
- Header `X-RateLimit-Limit` reflects total window quota.
- Header `X-RateLimit-Remaining` decrements by 1 on each successful request.
- When quota reaches 0, Gateway returns:
  - Status `429 Too Many Requests`.
  - Header `Retry-After: <seconds>`.
  - JSON payload `{ "success": false, "error": { "code": "RATE_LIMIT_EXCEEDED" } }`.
