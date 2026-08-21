-- =========================================================================
-- Order Service (order_db) - Seed Data
-- =========================================================================

-- 1. Seed Orders
INSERT INTO orders (id, order_number, user_id, status, total_amount, currency, shipping_address)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'ORD-2026-0001', 'a0000000-0000-0000-0000-000000000004', 'CONFIRMED', 5298.00, 'USD', '742 Evergreen Terrace, Springfield, OR 97477'),
    ('10000000-0000-0000-0000-000000000002', 'ORD-2026-0002', 'a0000000-0000-0000-0000-000000000005', 'SHIPPED', 2499.00, 'USD', '221B Baker Street, London, NW1 6XE')
ON CONFLICT (order_number) DO NOTHING;

-- 2. Seed Order Items (Historical snapshots)
INSERT INTO order_items (id, order_id, product_id, product_name, quantity, unit_price, total_price)
VALUES
    ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000002', 'APIGuard Enterprise License (1 Year)', 1, 4999.00, 4999.00),
    ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000003', 'Distributed Rate Limiting Module', 1, 299.00, 299.00),
    ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-000000000001', 'APIGuard Security Gateway Appliance', 1, 2499.00, 2499.00)
ON CONFLICT (id) DO NOTHING;

-- 3. Seed Order Status History
INSERT INTO order_status_history (order_id, old_status, new_status, changed_at, changed_by)
VALUES
    ('10000000-0000-0000-0000-000000000001', NULL, 'PENDING', CURRENT_TIMESTAMP - INTERVAL '2 hours', 'customer'),
    ('10000000-0000-0000-0000-000000000001', 'PENDING', 'CONFIRMED', CURRENT_TIMESTAMP - INTERVAL '1 hour', 'system:inventory_service'),
    ('10000000-0000-0000-0000-000000000002', NULL, 'PENDING', CURRENT_TIMESTAMP - INTERVAL '1 day', 'customer'),
    ('10000000-0000-0000-0000-000000000002', 'PENDING', 'CONFIRMED', CURRENT_TIMESTAMP - INTERVAL '23 hours', 'system:inventory_service'),
    ('10000000-0000-0000-0000-000000000002', 'CONFIRMED', 'SHIPPED', CURRENT_TIMESTAMP - INTERVAL '4 hours', 'admin:fulfillment');
