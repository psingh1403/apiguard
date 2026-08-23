-- =========================================================================
-- User Service (user_db) - Migration 005: User Management & Security Extensions
-- =========================================================================

-- 1. Ensure Roles table has all supported roles
INSERT INTO roles (id, name)
VALUES
    ('11111111-1111-1111-1111-111111111101', 'admin'),
    ('11111111-1111-1111-1111-111111111102', 'operator'),
    ('11111111-1111-1111-1111-111111111103', 'developer'),
    ('11111111-1111-1111-1111-111111111104', 'user'),
    ('11111111-1111-1111-1111-111111111105', 'auditor')
ON CONFLICT (name) DO NOTHING;

-- 2. Update users status check constraint to support all enterprise states
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_status_check;
ALTER TABLE users 
  ADD CONSTRAINT users_status_check 
  CHECK (status IN ('active', 'suspended', 'pending', 'inactive', 'locked', 'deactivated'));

-- 3. Add locked_until and requested_role columns to users table
ALTER TABLE users 
  ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS requested_role VARCHAR(50) DEFAULT 'user';

CREATE INDEX IF NOT EXISTS idx_users_locked_until ON users(locked_until);
CREATE INDEX IF NOT EXISTS idx_users_requested_role ON users(requested_role);

-- 4. Password Reset Tokens Table
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_password_reset_token_hash ON password_reset_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_password_reset_user_id ON password_reset_tokens(user_id);
