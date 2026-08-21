-- =========================================================================
-- APIGuard Infrastructure - Multi-Database & Role Initialization
-- Database-per-Service Architecture: user_db, product_db, order_db, api_management_db
-- Strict Isolation: Revoke PUBLIC connect & scope access per service role
-- =========================================================================

-- 1. Create Independent Databases
CREATE DATABASE user_db;
CREATE DATABASE product_db;
CREATE DATABASE order_db;
CREATE DATABASE api_management_db;

-- 2. Create Dedicated Scoped Database Users (Database Isolation)
CREATE USER user_svc_user WITH ENCRYPTED PASSWORD 'user_svc_pass_123';
CREATE USER product_svc_user WITH ENCRYPTED PASSWORD 'product_svc_pass_123';
CREATE USER order_svc_user WITH ENCRYPTED PASSWORD 'order_svc_pass_123';
CREATE USER api_mgmt_user WITH ENCRYPTED PASSWORD 'api_mgmt_pass_123';

-- 3. Revoke default PUBLIC connection rights to enforce strict DB isolation
REVOKE CONNECT ON DATABASE user_db FROM PUBLIC;
REVOKE CONNECT ON DATABASE product_db FROM PUBLIC;
REVOKE CONNECT ON DATABASE order_db FROM PUBLIC;
REVOKE CONNECT ON DATABASE api_management_db FROM PUBLIC;

-- 4. Grant Permissions Scoped Exclusively to Owned Databases
-- user_db grants
GRANT CONNECT, ALL PRIVILEGES ON DATABASE user_db TO user_svc_user;
GRANT CONNECT, ALL PRIVILEGES ON DATABASE user_db TO postgres;

-- product_db grants
GRANT CONNECT, ALL PRIVILEGES ON DATABASE product_db TO product_svc_user;
GRANT CONNECT, ALL PRIVILEGES ON DATABASE product_db TO postgres;

-- order_db grants
GRANT CONNECT, ALL PRIVILEGES ON DATABASE order_db TO order_svc_user;
GRANT CONNECT, ALL PRIVILEGES ON DATABASE order_db TO postgres;

-- api_management_db grants
GRANT CONNECT, ALL PRIVILEGES ON DATABASE api_management_db TO api_mgmt_user;
GRANT CONNECT, ALL PRIVILEGES ON DATABASE api_management_db TO postgres;

-- Connect to user_db and configure schema permissions
\connect user_db
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT ALL ON SCHEMA public TO user_svc_user;
GRANT ALL ON SCHEMA public TO postgres;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO user_svc_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO user_svc_user;

-- Connect to product_db and configure schema permissions
\connect product_db
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT ALL ON SCHEMA public TO product_svc_user;
GRANT ALL ON SCHEMA public TO postgres;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO product_svc_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO product_svc_user;

-- Connect to order_db and configure schema permissions
\connect order_db
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT ALL ON SCHEMA public TO order_svc_user;
GRANT ALL ON SCHEMA public TO postgres;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO order_svc_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO order_svc_user;

-- Connect to api_management_db and configure schema permissions
\connect api_management_db
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT ALL ON SCHEMA public TO api_mgmt_user;
GRANT ALL ON SCHEMA public TO postgres;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO api_mgmt_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO api_mgmt_user;
