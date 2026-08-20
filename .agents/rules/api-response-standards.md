---
description: Unified API response, error formatting, and HTTP status codes standard.
always_on: true
---

# APIGuard API Response & Error Standards

1. **Successful Response Envelope**:
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "requestId": "req_abc123",
    "timestamp": "2026-08-19T10:30:00.000Z"
  }
}
```

2. **Standard Error Envelope**:
```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Please retry after 30 seconds.",
    "statusCode": 429,
    "requestId": "req_abc123",
    "details": null
  }
}
```

3. **Standard Error Codes**:
- `UNAUTHORIZED` (401): Missing or invalid JWT / API Key.
- `FORBIDDEN` (403): User does not possess the required role.
- `NOT_FOUND` (404): Route or resource does not exist.
- `RATE_LIMIT_EXCEEDED` (429): Quota or burst rate exceeded.
- `SERVICE_UNAVAILABLE` (503): Downstream service offline or Circuit Breaker OPEN.
- `GATEWAY_TIMEOUT` (504): Downstream service timed out.
- `INTERNAL_SERVER_ERROR` (500): Unexpected gateway fault.
