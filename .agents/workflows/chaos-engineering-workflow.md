# Chaos Engineering & Resilience Verification Workflow

This workflow systematically validates APIGuard's fault tolerance mechanisms.

## Chaos Scenarios

### Scenario 1: Downstream Timeout Simulation
1. Target service introduces artificial delay exceeding route timeout (e.g. 5000ms delay with 2000ms timeout).
2. Gateway aborts request at 2000ms and returns `504 Gateway Timeout`.
3. Asserts Prometheus records `gateway_timeout_total`.

### Scenario 2: Circuit Breaker Trip (`CLOSED` -> `OPEN`)
1. Inject simulated 500 errors into `payment-service` at 60% error rate over 10 seconds.
2. Gateway Circuit Breaker detects failure threshold breached and transitions to `OPEN`.
3. Subsequent requests immediately fail fast with `503 Service Unavailable` without placing load on downstream.
4. Circuit Breaker metric emits `circuit_breaker_state{service="payment-service", state="open"}`.

### Scenario 3: Circuit Breaker Recovery (`OPEN` -> `HALF-OPEN` -> `CLOSED`)
1. Remove downstream faults.
2. After configured sleep window (e.g. 10s), Circuit Breaker transitions to `HALF-OPEN`.
3. Gateway allows a limited trial request.
4. On successful trial, state resets to `CLOSED`.

### Scenario 4: Redis Outage Graceful Degradation
1. Simulate Redis disconnection.
2. Gateway fails open or falls back to in-memory fallback counters while logging critical alert.
