-- =========================================================================
-- API Management Service (api_management_db) - Migration 004: Seed Routes, Rate Limits, Consumers & Policies
-- =========================================================================

-- 1. Seed Rate Limit Policies
INSERT INTO rate_limit_policies (id, name, description, scope, limit_count, "window", window_seconds, burst_limit, action, status_code, error_message, enabled)
VALUES
    ('60000000-0000-0000-0000-000000000001', 'Auth Endpoint Strict Limit', 'Strict limit for login and registration endpoints to prevent brute-force attacks', 'IP', 15, 'MINUTE', 60, 5, 'BLOCK', 429, 'Too many authentication attempts. Please wait 1 minute.', true),
    ('60000000-0000-0000-0000-000000000002', 'Community Free Tier', 'Standard tier limit for free consumers and public API exploration', 'IP', 60, 'MINUTE', 60, 10, 'BLOCK', 429, 'Community tier rate limit of 60 req/min exceeded.', true),
    ('60000000-0000-0000-0000-000000000003', 'Starter Developer Tier', 'Standard rate limit for registered developers and apps', 'API_KEY', 300, 'MINUTE', 60, 50, 'BLOCK', 429, 'Starter tier rate limit of 300 req/min exceeded.', true),
    ('60000000-0000-0000-0000-000000000004', 'Pro Business Tier', 'High volume tier for production partner integrations', 'API_KEY', 1200, 'MINUTE', 60, 200, 'BLOCK', 429, 'Pro tier rate limit of 1200 req/min exceeded.', true),
    ('60000000-0000-0000-0000-000000000005', 'Enterprise Dedicated Tier', 'High-throughput dedicated enterprise tier', 'API_KEY', 5000, 'MINUTE', 60, 1000, 'BLOCK', 429, 'Enterprise tier rate limit of 5000 req/min exceeded.', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Seed Dynamic Ingress Routes
INSERT INTO routes (id, name, path, method, service_id, target_url, auth_type, rate_limit_policy_id, timeout_ms, retry_count, cors_enabled, enabled, plugins)
VALUES
    -- User Service Routes
    ('70000000-0000-0000-0000-000000000001', 'User Authentication Flow', '/api/v1/auth', 'ALL', '30000000-0000-0000-0000-000000000001', 'http://localhost:3001/api/v1/auth', 'NONE', '60000000-0000-0000-0000-000000000001', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000002', 'User Profile & Identity API', '/api/v1/users', 'ALL', '30000000-0000-0000-0000-000000000001', 'http://localhost:3001/api/v1/users', 'JWT', '60000000-0000-0000-0000-000000000003', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000003', 'Account Security Center', '/api/v1/account', 'ALL', '30000000-0000-0000-0000-000000000001', 'http://localhost:3001/api/v1/account', 'JWT', '60000000-0000-0000-0000-000000000003', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000004', 'Admin User Management API', '/api/v1/admin/users', 'ALL', '30000000-0000-0000-0000-000000000001', 'http://localhost:3001/api/v1/admin/users', 'JWT', '60000000-0000-0000-0000-000000000004', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),

    -- Product Service Routes
    ('70000000-0000-0000-0000-000000000005', 'Product Catalog API', '/api/v1/products', 'ALL', '30000000-0000-0000-0000-000000000002', 'http://localhost:3002/api/v1/products', 'NONE', '60000000-0000-0000-0000-000000000002', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000006', 'Product Categories API', '/api/v1/categories', 'ALL', '30000000-0000-0000-0000-000000000002', 'http://localhost:3002/api/v1/categories', 'NONE', '60000000-0000-0000-0000-000000000002', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000007', 'Inventory Stock API', '/api/v1/inventory', 'ALL', '30000000-0000-0000-0000-000000000002', 'http://localhost:3002/api/v1/inventory', 'JWT', '60000000-0000-0000-0000-000000000003', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),

    -- Order Service Routes
    ('70000000-0000-0000-0000-000000000008', 'Orders & Checkout API', '/api/v1/orders', 'ALL', '30000000-0000-0000-0000-000000000003', 'http://localhost:3003/api/v1/orders', 'JWT', '60000000-0000-0000-0000-000000000003', 10000, 3, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),

    -- API Management Service Routes
    ('70000000-0000-0000-0000-000000000009', 'Service Registry API', '/api/v1/services', 'ALL', '30000000-0000-0000-0000-000000000004', 'http://localhost:3004/api/v1/services', 'JWT', '60000000-0000-0000-0000-000000000004', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000010', 'API Registry API', '/api/v1/apis', 'ALL', '30000000-0000-0000-0000-000000000004', 'http://localhost:3004/api/v1/apis', 'JWT', '60000000-0000-0000-0000-000000000004', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000011', 'API Key Management API', '/api/v1/api-keys', 'ALL', '30000000-0000-0000-0000-000000000004', 'http://localhost:3004/api/v1/api-keys', 'JWT', '60000000-0000-0000-0000-000000000004', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000012', 'Ingress Routes API', '/api/v1/routes', 'ALL', '30000000-0000-0000-0000-000000000004', 'http://localhost:3004/api/v1/routes', 'JWT', '60000000-0000-0000-0000-000000000004', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000013', 'Rate Limits API', '/api/v1/rate-limits', 'ALL', '30000000-0000-0000-0000-000000000004', 'http://localhost:3004/api/v1/rate-limits', 'JWT', '60000000-0000-0000-0000-000000000004', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000014', 'Consumers API', '/api/v1/consumers', 'ALL', '30000000-0000-0000-0000-000000000004', 'http://localhost:3004/api/v1/consumers', 'JWT', '60000000-0000-0000-0000-000000000004', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000015', 'Platform Analytics API', '/api/v1/analytics', 'ALL', '30000000-0000-0000-0000-000000000004', 'http://localhost:3004/api/v1/analytics', 'JWT', '60000000-0000-0000-0000-000000000004', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000016', 'Centralized Logs API', '/api/v1/logs', 'ALL', '30000000-0000-0000-0000-000000000004', 'http://localhost:3004/api/v1/logs', 'JWT', '60000000-0000-0000-0000-000000000004', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000017', 'Observability & Health API', '/api/v1/observability', 'ALL', '30000000-0000-0000-0000-000000000004', 'http://localhost:3004/api/v1/observability', 'JWT', '60000000-0000-0000-0000-000000000004', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000018', 'System Alerts API', '/api/v1/alerts', 'ALL', '30000000-0000-0000-0000-000000000004', 'http://localhost:3004/api/v1/alerts', 'JWT', '60000000-0000-0000-0000-000000000004', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000019', 'Platform Settings API', '/api/v1/settings', 'ALL', '30000000-0000-0000-0000-000000000004', 'http://localhost:3004/api/v1/settings', 'JWT', '60000000-0000-0000-0000-000000000004', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb),
    ('70000000-0000-0000-0000-000000000020', 'Dashboard Overview API', '/api/v1/dashboard', 'ALL', '30000000-0000-0000-0000-000000000004', 'http://localhost:3004/api/v1/dashboard', 'JWT', '60000000-0000-0000-0000-000000000004', 5000, 2, true, true, '[{"id":"p1","name":"W3C Trace Context","enabled":true}]'::jsonb)
ON CONFLICT (path, method) DO UPDATE SET
    target_url = EXCLUDED.target_url,
    auth_type = EXCLUDED.auth_type,
    rate_limit_policy_id = EXCLUDED.rate_limit_policy_id,
    timeout_ms = EXCLUDED.timeout_ms,
    retry_count = EXCLUDED.retry_count,
    cors_enabled = EXCLUDED.cors_enabled,
    enabled = EXCLUDED.enabled;

-- 3. Seed Default Consumers
INSERT INTO consumers (id, name, slug, email, tier, description, status, rate_limit_policy_id)
VALUES
    ('80000000-0000-0000-0000-000000000001', 'Acme E-Commerce Platform', 'acme-ecommerce', 'api@acme.corp', 'ENTERPRISE', 'Primary corporate client consuming catalog and orders', 'ACTIVE', '60000000-0000-0000-0000-000000000005'),
    ('80000000-0000-0000-0000-000000000002', 'Mobile Client Application', 'mobile-client-app', 'mobile-dev@apiguard.dev', 'PRO', 'Official iOS and Android native applications', 'ACTIVE', '60000000-0000-0000-0000-000000000004'),
    ('80000000-0000-0000-0000-000000000003', 'Analytics & Reporting Bot', 'analytics-reporting-bot', 'ops@analytics.io', 'STARTER', 'Read-only metrics and reporting pipeline consumer', 'ACTIVE', '60000000-0000-0000-0000-000000000003')
ON CONFLICT (slug) DO NOTHING;

-- Link existing default API keys to consumers
UPDATE api_keys SET consumer_id = '80000000-0000-0000-0000-000000000001' WHERE id = '50000000-0000-0000-0000-000000000001';
UPDATE api_keys SET consumer_id = '80000000-0000-0000-0000-000000000003' WHERE id = '50000000-0000-0000-0000-000000000002';

-- 4. Seed Alert Rules
INSERT INTO alert_rules (id, name, metric, operator, threshold, unit, evaluation_period, severity, service_id, notification_channels, enabled)
VALUES
    ('90000000-0000-0000-0000-000000000001', 'High 5xx Gateway Error Rate', 'http_5xx_rate', '>=', 5, '%', '5m', 'CRITICAL', 'api-gateway', '{"email","slack"}', true),
    ('90000000-0000-0000-0000-000000000002', 'High Downstream Latency (P95)', 'http_p95_latency', '>=', 500, 'ms', '5m', 'HIGH', 'order-service', '{"email","slack"}', true),
    ('90000000-0000-0000-0000-000000000003', 'Rate Limit Spike Detected', 'ratelimit_violation_rate', '>=', 50, 'req/s', '1m', 'MEDIUM', 'api-gateway', '{"email"}', true),
    ('90000000-0000-0000-0000-000000000004', 'PostgreSQL Connection Saturation', 'db_active_connections', '>=', 85, '%', '5m', 'HIGH', 'all', '{"email","slack"}', true)
ON CONFLICT (id) DO NOTHING;

-- 5. Seed Initial Platform Settings
INSERT INTO platform_settings (key, value)
VALUES
    ('general', '{"instanceName":"APIGuard Production Cluster","environment":"development","clusterRegion":"us-east-1","adminEmail":"admin@apiguard.dev","maintenanceMode":false}'::jsonb),
    ('gateway', '{"port":3000,"host":"0.0.0.0","defaultTimeoutMs":5000,"maxRetries":2,"enableHttp2":true,"enableGzip":true,"enableWebSockets":true}'::jsonb),
    ('auth', '{"jwtExpiration":"1d","jwtRefreshExpiration":"7d","apiKeyHeaderName":"X-API-Key","allowAnonymousAccess":true,"enforce2FAForAdmins":false}'::jsonb),
    ('rateLimit', '{"globalLimitPerMin":1000,"burstMultiplier":1.5,"blockDurationSeconds":60,"failOpenOnRedisError":true}'::jsonb),
    ('logging', '{"logLevel":"info","enableLokiStream":true,"enableTraceContext":true,"sampleRatePercent":100}'::jsonb),
    ('cors', '{"allowedOrigins":["*"],"allowedMethods":["GET","POST","PUT","PATCH","DELETE","OPTIONS"],"allowedHeaders":["Content-Type","Authorization","X-API-Key","X-Request-Id","X-Correlation-Id"],"maxAgeSeconds":86400}'::jsonb),
    ('notification', '{"emailAlertsEnabled":true,"slackWebhookUrl":"https://hooks.slack.com/services/mock","pagerDutyApiKey":"","incidentAutoResolveMinutes":60}'::jsonb)
ON CONFLICT (key) DO NOTHING;
