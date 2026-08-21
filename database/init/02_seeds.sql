-- ==========================================
-- APIGuard - PostgreSQL Seed Data
-- ==========================================

-- 1. Seed Users (password is 'Password123!' hashed with bcrypt or SHA256)
INSERT INTO users (id, email, password_hash, name, role, is_active)
VALUES
    ('a0000000-0000-0000-0000-000000000001', 'admin@apiguard.dev', '$2b$10$epR4QvA76ZgN1lM7rP6gse4c4l7Y1yN56H7g4F8u1I9o8E6r2K3uW', 'Pushpendra Singh (Admin)', 'admin', true),
    ('a0000000-0000-0000-0000-000000000002', 'operator@apiguard.dev', '$2b$10$epR4QvA76ZgN1lM7rP6gse4c4l7Y1yN56H7g4F8u1I9o8E6r2K3uW', 'Ops Engineer', 'operator', true),
    ('a0000000-0000-0000-0000-000000000003', 'developer@apiguard.dev', '$2b$10$epR4QvA76ZgN1lM7rP6gse4c4l7Y1yN56H7g4F8u1I9o8E6r2K3uW', 'Dev Lead', 'developer', true),
    ('a0000000-0000-0000-0000-000000000004', 'alex.smith@example.com', '$2b$10$epR4QvA76ZgN1lM7rP6gse4c4l7Y1yN56H7g4F8u1I9o8E6r2K3uW', 'Alex Smith', 'user', true),
    ('a0000000-0000-0000-0000-000000000005', 'maria.garcia@example.com', '$2b$10$epR4QvA76ZgN1lM7rP6gse4c4l7Y1yN56H7g4F8u1I9o8E6r2K3uW', 'Maria Garcia', 'user', true)
ON CONFLICT (email) DO NOTHING;

-- 2. Seed Services
INSERT INTO services (id, name, slug, base_url, version, health_endpoint, status, description, tags)
VALUES
    ('b0000000-0000-0000-0000-000000000001', 'User Service', 'user-service', 'http://user-service:3001', '1.0.0', '/health', 'healthy', 'Handles user profile, authentication context, and credentials.', '{"users", "auth", "core"}'),
    ('b0000000-0000-0000-0000-000000000002', 'Product Service', 'product-service', 'http://product-service:3002', '1.0.0', '/health', 'healthy', 'Catalog, inventory levels, and product metadata service.', '{"products", "catalog", "inventory"}'),
    ('b0000000-0000-0000-0000-000000000003', 'Order Service', 'order-service', 'http://order-service:3003', '1.0.0', 'healthy', 'healthy', 'Order placement, checkout processing, and order lifecycle.', '{"orders", "checkout", "transactional"}')
ON CONFLICT (slug) DO NOTHING;

-- 3. Seed Rate Limit Policies
INSERT INTO rate_limit_policies (id, name, dimension, limit_count, window_seconds, burst_limit, description, is_default)
VALUES
    ('c0000000-0000-0000-0000-000000000001', 'Default Anonymous IP Limiter', 'ip', 100, 60, 150, 'Standard IP-based throttling for unauthenticated requests.', true),
    ('c0000000-0000-0000-0000-000000000002', 'Free Tier API Key Rate Limit', 'apiKey', 1000, 60, 1200, 'Tier 1 Developer rate limit (1000 requests / min).', false),
    ('c0000000-0000-0000-0000-000000000003', 'Pro Tier API Key Rate Limit', 'apiKey', 5000, 60, 6000, 'Tier 2 Pro rate limit (5000 requests / min).', false),
    ('c0000000-0000-0000-0000-000000000004', 'Enterprise Tier Rate Limit', 'apiKey', 20000, 60, 25000, 'Enterprise tier high throughput (20,000 requests / min).', false)
ON CONFLICT (name) DO NOTHING;

-- 4. Seed Dynamic Routes
INSERT INTO routes (id, name, path_pattern, target_service_url, service_id, strip_prefix, methods, auth_required, allowed_roles, rate_limit_policy_id, timeout_ms, retry_attempts, circuit_breaker_enabled, is_active)
VALUES
    ('d0000000-0000-0000-0000-000000000001', 'User Service API', '/api/v1/users/*', 'http://user-service:3001', 'b0000000-0000-0000-0000-000000000001', '/api/v1/users', '{"GET","POST","PUT","PATCH","DELETE"}', true, '{"admin","user","operator","developer"}', 'c0000000-0000-0000-0000-000000000002', 3000, 3, true, true),
    ('d0000000-0000-0000-0000-000000000002', 'Product Catalog API', '/api/v1/products/*', 'http://product-service:3002', 'b0000000-0000-0000-0000-000000000002', '/api/v1/products', '{"GET","POST","PUT","DELETE"}', false, '{"admin","user","developer"}', 'c0000000-0000-0000-0000-000000000001', 2000, 2, true, true),
    ('d0000000-0000-0000-0000-000000000003', 'Order Processing API', '/api/v1/orders/*', 'http://order-service:3003', 'b0000000-0000-0000-0000-000000000003', '/api/v1/orders', '{"GET","POST","PATCH"}', true, '{"admin","user"}', 'c0000000-0000-0000-0000-000000000003', 5000, 3, true, true)
ON CONFLICT (id) DO NOTHING;

-- 5. Seed API Consumers
INSERT INTO consumers (id, user_id, name, key_hash, key_prefix, plan, rate_limit_policy_id, is_active, monthly_quota, used_quota)
VALUES
    ('e0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'APIGuard Core Internal Admin', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'ag_live_adm', 'ENTERPRISE', 'c0000000-0000-0000-0000-000000000004', true, 10000000, 48291),
    ('e0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000003', 'Acme E-Commerce Backend', '872f75a7c2a71d3a5e8f1f7d54b8a25c613e5a326ff1a0521e1a8ef13bf1e012', 'ag_live_acm', 'PRO', 'c0000000-0000-0000-0000-000000000003', true, 500000, 18243),
    ('e0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000004', 'Staging Test Runner', '4a8a08f09d37b73795649038408b5f3300d12607b3529e9415c716ecd383ec1e', 'ag_test_stg', 'FREE', 'c0000000-0000-0000-0000-000000000002', true, 100000, 3120)
ON CONFLICT (id) DO NOTHING;

-- 6. Seed Products
INSERT INTO products (id, name, description, price, inventory, category, sku, is_active)
VALUES
    ('f0000000-0000-0000-0000-000000000001', 'APIGuard Security Gateway Appliance', 'High-performance hardware/software edge gateway appliance with hardware acceleration.', 2499.00, 45, 'Hardware', 'APG-HW-001', true),
    ('f0000000-0000-0000-0000-000000000002', 'APIGuard Enterprise License (1 Year)', 'Dedicated support, custom plugins, SLA guarantee, and unlimited downstream services.', 4999.00, 999, 'Software', 'APG-LIC-ENT-1Y', true),
    ('f0000000-0000-0000-0000-000000000003', 'Distributed Rate Limiting Module', 'Redis cluster-backed token bucket and sliding window rate limiter add-on.', 299.00, 500, 'Add-ons', 'APG-MOD-RL-01', true),
    ('f0000000-0000-0000-0000-000000000004', 'Advanced Observability Pack', 'Prometheus & OpenTelemetry exporters with pre-built Grafana enterprise dashboard panels.', 199.00, 500, 'Add-ons', 'APG-MOD-OBS-01', true)
ON CONFLICT (sku) DO NOTHING;

-- 7. Seed Orders & Order Items
INSERT INTO orders (id, user_id, total_amount, status, shipping_address)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000004', 5298.00, 'PAID', '742 Evergreen Terrace, Springfield, OR 97477'),
    ('10000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000005', 2499.00, 'SHIPPED', '221B Baker Street, London, NW1 6XE')
ON CONFLICT (id) DO NOTHING;

INSERT INTO order_items (id, order_id, product_id, quantity, unit_price)
VALUES
    ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000002', 1, 4999.00),
    ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000003', 1, 299.00),
    ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-000000000001', 1, 2499.00)
ON CONFLICT (id) DO NOTHING;

-- 8. Seed Security Events
INSERT INTO security_events (id, request_id, event_type, severity, ip_address, endpoint, http_method, status_code, metadata)
VALUES
    ('30000000-0000-0000-0000-000000000001', 'req-98421b-84a1', 'RATE_LIMIT_EXCEEDED', 'WARNING', '198.51.100.42', '/api/v1/orders', 'POST', 429, '{"rateLimitPolicy": "Free Tier API Key Rate Limit", "limit": 1000, "window": "60s"}'),
    ('30000000-0000-0000-0000-000000000002', 'req-77192a-33b0', 'UNAUTHORIZED_ACCESS', 'WARNING', '203.0.113.19', '/api/v1/users', 'GET', 401, '{"reason": "Expired or missing bearer token"}'),
    ('30000000-0000-0000-0000-000000000003', 'req-11093c-99d8', 'CIRCUIT_BREAKER_TRIGGERED', 'CRITICAL', '127.0.0.1', '/api/v1/products', 'GET', 503, '{"service": "product-service", "consecutiveErrors": 5}')
ON CONFLICT (id) DO NOTHING;
