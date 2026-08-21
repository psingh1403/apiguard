-- =========================================================================
-- User Service (user_db) - Migration 004: User Profile Avatar
-- =========================================================================

ALTER TABLE users 
  ADD COLUMN IF NOT EXISTS avatar_url TEXT;
