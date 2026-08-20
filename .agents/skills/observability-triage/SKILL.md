---
name: observability-triage
description: Runbook to investigate system anomalies using Request IDs, Trace IDs, Loki logs, and Prometheus metrics.
---

# Observability Triage Skill

Use this skill when diagnosing slow requests, error spikes, or downstream outages.

## Triaging Steps
1. **Locate Request ID**:
   - Extract `X-Request-Id` (e.g. `req_abc123`) from client response headers or failure reports.
2. **Search Loki Structured Logs**:
   - Query: `{app="api-gateway"} |= "req_abc123"`
   - Trace log progression from Gateway -> Microservice -> Database response.
3. **Analyze OpenTelemetry Waterfall in Grafana**:
   - Locate corresponding `traceId` to pinpoint latency bottlenecks (e.g. identify if delay occurred in Gateway, Order Service, or Postgres query).
4. **Inspect Prometheus Metrics**:
   - Query `http_request_duration_seconds_bucket` for P95 and P99 latency percentiles.
   - Query `circuit_breaker_state` to see if downstream circuit has tripped open.
