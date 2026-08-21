-- =========================================================================
-- API Management Service (api_management_db) - Seed Data
-- =========================================================================

-- 1. Seed Registered Backend Services
INSERT INTO services (id, name, slug, description, host, port, protocol, base_url, version, environment, status, health_check_url, metrics_url, open_api_url)
VALUES
    ('30000000-0000-0000-0000-000000000001', 'User Service', 'user-service', 'Core identity, authentication, and user profile service', 'localhost', 3001, 'http', 'http://localhost:3001', '1.0.0', 'development', 'UP', 'http://localhost:3001/health', 'http://localhost:3001/metrics', 'http://localhost:3001/openapi.json'),
    ('30000000-0000-0000-0000-000000000002', 'Product Service', 'product-service', 'Product catalog, categories, pricing, and atomic inventory service', 'localhost', 3002, 'http', 'http://localhost:3002', '1.0.0', 'development', 'UP', 'http://localhost:3002/health', 'http://localhost:3002/metrics', 'http://localhost:3002/openapi.json'),
    ('30000000-0000-0000-0000-000000000003', 'Order Service', 'order-service', 'Order lifecycle management, status auditing, and Saga fulfillment', 'localhost', 3003, 'http', 'http://localhost:3003', '1.0.0', 'development', 'UP', 'http://localhost:3003/health', 'http://localhost:3003/metrics', 'http://localhost:3003/openapi.json'),
    ('30000000-0000-0000-0000-000000000004', 'API Management Service', 'api-management-service', 'Service registry, API registry, versioning, keys, and policy service', 'localhost', 3004, 'http', 'http://localhost:3004', '1.0.0', 'development', 'UP', 'http://localhost:3004/health', 'http://localhost:3004/metrics', 'http://localhost:3004/openapi.json')
ON CONFLICT (slug) DO NOTHING;

-- 2. Seed Managed APIs
INSERT INTO apis (id, name, slug, description, service_id, base_path, upstream_url, version, status, authentication_required, rate_limit_enabled, open_api_url, health_check_url)
VALUES
    ('40000000-0000-0000-0000-000000000001', 'Auth API', 'auth-api', 'User registration, login, and JWT token refresh', '30000000-0000-0000-0000-000000000001', '/api/v1/auth', 'http://localhost:3001/api/v1/auth', 'v1', 'ACTIVE', false, true, 'http://localhost:3001/openapi.json', 'http://localhost:3001/health'),
    ('40000000-0000-0000-0000-000000000002', 'Users API', 'users-api', 'User profile management and admin user operations', '30000000-0000-0000-0000-000000000001', '/api/v1/users', 'http://localhost:3001/api/v1/users', 'v1', 'ACTIVE', true, true, 'http://localhost:3001/openapi.json', 'http://localhost:3001/health'),
    ('40000000-0000-0000-0000-000000000003', 'Products API', 'products-api', 'Product catalog exploration and management', '30000000-0000-0000-0000-000000000002', '/api/v1/products', 'http://localhost:3002/api/v1/products', 'v1', 'ACTIVE', false, true, 'http://localhost:3002/openapi.json', 'http://localhost:3002/health'),
    ('40000000-0000-0000-0000-000000000004', 'Categories API', 'categories-api', 'Product taxonomy and category hierarchy', '30000000-0000-0000-0000-000000000002', '/api/v1/categories', 'http://localhost:3002/api/v1/categories', 'v1', 'ACTIVE', false, true, 'http://localhost:3002/openapi.json', 'http://localhost:3002/health'),
    ('40000000-0000-0000-0000-000000000005', 'Inventory API', 'inventory-api', 'Real-time stock availability and inventory reservation', '30000000-0000-0000-0000-000000000002', '/api/v1/inventory', 'http://localhost:3002/api/v1/inventory', 'v1', 'ACTIVE', true, true, 'http://localhost:3002/openapi.json', 'http://localhost:3002/health'),
    ('40000000-0000-0000-0000-000000000006', 'Orders API', 'orders-api', 'Order placement, cancellation, and status tracking', '30000000-0000-0000-0000-000000000003', '/api/v1/orders', 'http://localhost:3003/api/v1/orders', 'v1', 'ACTIVE', true, true, 'http://localhost:3003/openapi.json', 'http://localhost:3003/health'),
    ('40000000-0000-0000-0000-000000000007', 'Service Registry API', 'services-registry-api', 'Service registration and active health discovery', '30000000-0000-0000-0000-000000000004', '/api/v1/services', 'http://localhost:3004/api/v1/services', 'v1', 'ACTIVE', true, true, 'http://localhost:3004/openapi.json', 'http://localhost:3004/health'),
    ('40000000-0000-0000-0000-000000000008', 'API Registry API', 'apis-registry-api', 'API management, documentation, and versioning registry', '30000000-0000-0000-0000-000000000004', '/api/v1/apis', 'http://localhost:3004/api/v1/apis', 'v1', 'ACTIVE', true, true, 'http://localhost:3004/openapi.json', 'http://localhost:3004/health'),
    ('40000000-0000-0000-0000-000000000009', 'API Keys API', 'api-keys-api', 'API key provisioning, rotation, and revocation', '30000000-0000-0000-0000-000000000004', '/api/v1/api-keys', 'http://localhost:3004/api/v1/api-keys', 'v1', 'ACTIVE', true, true, 'http://localhost:3004/openapi.json', 'http://localhost:3004/health')
ON CONFLICT (slug) DO NOTHING;

-- 3. Seed API Versions
INSERT INTO api_versions (api_id, version, status, release_date)
SELECT id, 'v1', 'ACTIVE', CURRENT_TIMESTAMP FROM apis
ON CONFLICT (api_id, version) DO NOTHING;

-- 4. Seed Default Admin & Developer API Keys
-- Raw Secret: ag_live_dev_master_key_1234567890abcdef (for development/testing)
INSERT INTO api_keys (id, name, prefix, key_hash, status, scopes, expires_at)
VALUES
    ('50000000-0000-0000-0000-000000000001', 'Default Master Development Key', 'ag_live_dev_...', encode(digest('ag_live_dev_master_key_1234567890abcdef', 'sha256'), 'hex'), 'ACTIVE', ARRAY['admin:*', 'users:read', 'users:write', 'products:read', 'products:write', 'orders:read', 'orders:write', 'apis:read', 'apis:write', 'services:read', 'services:write'], CURRENT_TIMESTAMP + INTERVAL '365 days'),
    ('50000000-0000-0000-0000-000000000002', 'Read-Only Auditor Key', 'ag_live_aud_...', encode(digest('ag_live_auditor_key_1234567890abcdef', 'sha256'), 'hex'), 'ACTIVE', ARRAY['users:read', 'products:read', 'orders:read', 'apis:read', 'services:read'], CURRENT_TIMESTAMP + INTERVAL '365 days')
ON CONFLICT (key_hash) DO NOTHING;
