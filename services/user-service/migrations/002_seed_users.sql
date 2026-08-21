-- =========================================================================
-- User Service (user_db) - Seed Data
-- =========================================================================

-- Insert Roles
INSERT INTO roles (id, name)
VALUES
    ('11111111-1111-1111-1111-111111111101', 'admin'),
    ('11111111-1111-1111-1111-111111111102', 'operator'),
    ('11111111-1111-1111-1111-111111111103', 'developer'),
    ('11111111-1111-1111-1111-111111111104', 'user')
ON CONFLICT (name) DO NOTHING;

-- Insert Users (Password: Password123! hashed with bcrypt)
INSERT INTO users (id, first_name, last_name, email, password_hash, phone, status, email_verified)
VALUES
    ('a0000000-0000-0000-0000-000000000001', 'Pushpendra', 'Singh', 'admin@apiguard.dev', '$2b$10$epR4QvA76ZgN1lM7rP6gse4c4l7Y1yN56H7g4F8u1I9o8E6r2K3uW', '+1-555-0101', 'active', true),
    ('a0000000-0000-0000-0000-000000000002', 'Sarah', 'Connor', 'operator@apiguard.dev', '$2b$10$epR4QvA76ZgN1lM7rP6gse4c4l7Y1yN56H7g4F8u1I9o8E6r2K3uW', '+1-555-0102', 'active', true),
    ('a0000000-0000-0000-0000-000000000003', 'Dave', 'DevOps', 'developer@apiguard.dev', '$2b$10$epR4QvA76ZgN1lM7rP6gse4c4l7Y1yN56H7g4F8u1I9o8E6r2K3uW', '+1-555-0103', 'active', true),
    ('a0000000-0000-0000-0000-000000000004', 'Alex', 'Smith', 'alex.smith@example.com', '$2b$10$epR4QvA76ZgN1lM7rP6gse4c4l7Y1yN56H7g4F8u1I9o8E6r2K3uW', '+1-555-0104', 'active', true),
    ('a0000000-0000-0000-0000-000000000005', 'Maria', 'Garcia', 'maria.garcia@example.com', '$2b$10$epR4QvA76ZgN1lM7rP6gse4c4l7Y1yN56H7g4F8u1I9o8E6r2K3uW', '+1-555-0105', 'active', true)
ON CONFLICT (email) DO NOTHING;

-- Link Users to Roles
INSERT INTO user_roles (user_id, role_id)
VALUES
    ('a0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111101'), -- Pushpendra -> admin
    ('a0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111103'), -- Pushpendra -> developer
    ('a0000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111102'), -- Sarah -> operator
    ('a0000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111103'), -- Dave -> developer
    ('a0000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111104'), -- Alex -> user
    ('a0000000-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111104')  -- Maria -> user
ON CONFLICT (user_id, role_id) DO NOTHING;
