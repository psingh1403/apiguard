-- =========================================================================
-- Product Service (product_db) - Seed Data
-- =========================================================================

-- 1. Seed Categories
INSERT INTO categories (id, name, slug)
VALUES
    ('22222222-2222-2222-2222-222222222201', 'Hardware Appliances', 'hardware-appliances'),
    ('22222222-2222-2222-2222-222222222202', 'Software Licenses', 'software-licenses'),
    ('22222222-2222-2222-2222-222222222203', 'Modules & Add-ons', 'modules-addons')
ON CONFLICT (slug) DO NOTHING;

-- 2. Seed Products
INSERT INTO products (id, name, slug, description, sku, category_id, price, currency, status)
VALUES
    ('f0000000-0000-0000-0000-000000000001', 'APIGuard Security Gateway Appliance', 'apiguard-security-gateway-appliance', 'High-performance hardware/software edge gateway appliance with hardware crypto acceleration.', 'APG-HW-001', '22222222-2222-2222-2222-222222222201', 2499.00, 'USD', 'active'),
    ('f0000000-0000-0000-0000-000000000002', 'APIGuard Enterprise License (1 Year)', 'apiguard-enterprise-license-1y', 'Dedicated support, custom plugins, SLA guarantee, and unlimited downstream microservices.', 'APG-LIC-ENT-1Y', '22222222-2222-2222-2222-222222222202', 4999.00, 'USD', 'active'),
    ('f0000000-0000-0000-0000-000000000003', 'Distributed Rate Limiting Module', 'distributed-rate-limiting-module', 'Redis cluster-backed token bucket and sliding window rate limiter add-on with zero lock contention.', 'APG-MOD-RL-01', '22222222-2222-2222-2222-222222222203', 299.00, 'USD', 'active'),
    ('f0000000-0000-0000-0000-000000000004', 'Advanced Observability Pack', 'advanced-observability-pack', 'Prometheus & OpenTelemetry exporters with pre-built Grafana enterprise dashboard panels.', 'APG-MOD-OBS-01', '22222222-2222-2222-2222-222222222203', 199.00, 'USD', 'active')
ON CONFLICT (sku) DO NOTHING;

-- 3. Seed Inventory
INSERT INTO inventory (product_id, available_qty, reserved_qty)
VALUES
    ('f0000000-0000-0000-0000-000000000001', 50, 0),
    ('f0000000-0000-0000-0000-000000000002', 1000, 0),
    ('f0000000-0000-0000-0000-000000000003', 500, 0),
    ('f0000000-0000-0000-0000-000000000004', 500, 0)
ON CONFLICT (product_id) DO NOTHING;

-- 4. Seed Product Price History
INSERT INTO product_prices (product_id, price, currency, effective_from)
VALUES
    ('f0000000-0000-0000-0000-000000000001', 2499.00, 'USD', CURRENT_TIMESTAMP),
    ('f0000000-0000-0000-0000-000000000002', 4999.00, 'USD', CURRENT_TIMESTAMP),
    ('f0000000-0000-0000-0000-000000000003', 299.00, 'USD', CURRENT_TIMESTAMP),
    ('f0000000-0000-0000-0000-000000000004', 199.00, 'USD', CURRENT_TIMESTAMP);
