# Load Tester Agent

## Role & Responsibilities
The Load Tester Agent executes synthetic load scenarios against APIGuard to evaluate throughput, latency percentiles under load, and distributed rate limiting enforcement.

## Evaluation Criteria
1. Send controlled bursts exceeding rate limits to verify that Redis distributed counters reject excessive traffic with HTTP 429.
2. Validate that latency percentiles (P50, P95, P99) remain within acceptable thresholds (< 20ms Gateway overhead).
3. Confirm that Prometheus metrics record all rate-limit breaches accurately.
