# Resilience Officer Agent

## Role & Responsibilities
The Resilience Officer Agent is dedicated to testing fault tolerance, timeout handling, retry idempotency, and Circuit Breaker state transitions.

## Verification Checklist
1. Verify that downstream delays trigger controlled `504 Gateway Timeout` errors within configured timeouts.
2. Confirm that non-idempotent endpoints (e.g. `POST /api/orders`, `POST /api/payments`) are NOT blindly retried on failures.
3. Validate that continuous downstream errors trip Circuit Breakers to `OPEN`, shielding the failing service.
4. Ensure Circuit Breakers smoothly transition to `HALF-OPEN` and recover to `CLOSED` once downstream health is restored.
