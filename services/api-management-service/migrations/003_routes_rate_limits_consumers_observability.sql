-- =========================================================================
-- API Management Service (api_management_db) - Migration 003: Routes, Rate Limits, Consumers & Observability
-- =========================================================================

-- 1. Rate Limit Policies Table
CREATE TABLE IF NOT EXISTS rate_limit_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    scope VARCHAR(50) NOT NULL DEFAULT 'IP' CHECK (scope IN ('IP', 'API_KEY', 'USER', 'ROUTE', 'GLOBAL')),
    limit_count INTEGER NOT NULL CHECK (limit_count > 0),
    "window" VARCHAR(50) NOT NULL DEFAULT 'MINUTE' CHECK ("window" IN ('SECOND', 'MINUTE', 'HOUR', 'DAY')),
    window_seconds INTEGER NOT NULL DEFAULT 60 CHECK (window_seconds > 0),
    burst_limit INTEGER NOT NULL DEFAULT 0,
    action VARCHAR(50) NOT NULL DEFAULT 'BLOCK' CHECK (action IN ('BLOCK', 'THROTTLE', 'LOG_ONLY')),
    status_code INTEGER NOT NULL DEFAULT 429,
    error_message TEXT DEFAULT 'Rate limit exceeded. Please retry later.',
    enabled BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_policies_scope ON rate_limit_policies(scope);
CREATE INDEX IF NOT EXISTS idx_rate_limit_policies_enabled ON rate_limit_policies(enabled);

DROP TRIGGER IF EXISTS update_rate_limit_policies_updated_at ON rate_limit_policies;
CREATE TRIGGER update_rate_limit_policies_updated_at
    BEFORE UPDATE ON rate_limit_policies
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 2. Ingress API Routes Table (Dynamic Gateway Routing)
CREATE TABLE IF NOT EXISTS routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    path VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL CHECK (method IN ('GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD', 'ALL')),
    service_id UUID REFERENCES services(id) ON DELETE SET NULL,
    target_url VARCHAR(255) NOT NULL,
    auth_type VARCHAR(50) NOT NULL DEFAULT 'JWT' CHECK (auth_type IN ('JWT', 'API_KEY', 'NONE')),
    rate_limit_policy_id UUID REFERENCES rate_limit_policies(id) ON DELETE SET NULL,
    timeout_ms INTEGER NOT NULL DEFAULT 5000 CHECK (timeout_ms > 0),
    retry_count INTEGER NOT NULL DEFAULT 2 CHECK (retry_count >= 0),
    cors_enabled BOOLEAN NOT NULL DEFAULT true,
    enabled BOOLEAN NOT NULL DEFAULT true,
    plugins JSONB NOT NULL DEFAULT '[]',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_routes_path_method UNIQUE (path, method)
);

CREATE INDEX IF NOT EXISTS idx_routes_path ON routes(path);
CREATE INDEX IF NOT EXISTS idx_routes_method ON routes(method);
CREATE INDEX IF NOT EXISTS idx_routes_service_id ON routes(service_id);
CREATE INDEX IF NOT EXISTS idx_routes_enabled ON routes(enabled);

DROP TRIGGER IF EXISTS update_routes_updated_at ON routes;
CREATE TRIGGER update_routes_updated_at
    BEFORE UPDATE ON routes
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 3. Consumers Table (API Consumer Accounts & Tiers)
CREATE TABLE IF NOT EXISTS consumers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255),
    tier VARCHAR(50) NOT NULL DEFAULT 'COMMUNITY' CHECK (tier IN ('FREE', 'COMMUNITY', 'STARTER', 'PRO', 'ENTERPRISE', 'CUSTOM')),
    description TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'INACTIVE')),
    rate_limit_policy_id UUID REFERENCES rate_limit_policies(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_consumers_slug ON consumers(slug);
CREATE INDEX IF NOT EXISTS idx_consumers_status ON consumers(status);
CREATE INDEX IF NOT EXISTS idx_consumers_tier ON consumers(tier);

DROP TRIGGER IF EXISTS update_consumers_updated_at ON consumers;
CREATE TRIGGER update_consumers_updated_at
    BEFORE UPDATE ON consumers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Link existing api_keys to consumers
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS consumer_id UUID REFERENCES consumers(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_api_keys_consumer_id ON api_keys(consumer_id);

-- 4. Alert Rules Table
CREATE TABLE IF NOT EXISTS alert_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    metric VARCHAR(100) NOT NULL,
    operator VARCHAR(10) NOT NULL CHECK (operator IN ('>', '>=', '<', '<=', '==', '!=')),
    threshold NUMERIC NOT NULL,
    unit VARCHAR(50) DEFAULT 'units',
    evaluation_period VARCHAR(50) NOT NULL DEFAULT '5m',
    severity VARCHAR(50) NOT NULL DEFAULT 'MEDIUM' CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO')),
    service_id VARCHAR(255),
    notification_channels TEXT[] NOT NULL DEFAULT '{"email"}',
    enabled BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_alert_rules_severity ON alert_rules(severity);
CREATE INDEX IF NOT EXISTS idx_alert_rules_enabled ON alert_rules(enabled);

DROP TRIGGER IF EXISTS update_alert_rules_updated_at ON alert_rules;
CREATE TRIGGER update_alert_rules_updated_at
    BEFORE UPDATE ON alert_rules
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 5. Alert Incidents Table
CREATE TABLE IF NOT EXISTS alert_incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_id UUID REFERENCES alert_rules(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    severity VARCHAR(50) NOT NULL DEFAULT 'MEDIUM',
    service VARCHAR(255),
    status VARCHAR(50) NOT NULL DEFAULT 'FIRING' CHECK (status IN ('FIRING', 'ACKNOWLEDGED', 'RESOLVED')),
    fired_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    acknowledged_at TIMESTAMPTZ,
    acknowledged_by VARCHAR(255),
    resolved_at TIMESTAMPTZ,
    metadata JSONB DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_alert_incidents_status ON alert_incidents(status);
CREATE INDEX IF NOT EXISTS idx_alert_incidents_fired_at ON alert_incidents(fired_at);

-- 6. Administrative Audit Logs Table
CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_user_id UUID,
    actor_email VARCHAR(255),
    actor_role VARCHAR(50),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id VARCHAR(255),
    details JSONB DEFAULT '{}',
    ip_address VARCHAR(100),
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_action ON admin_audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_resource_type ON admin_audit_logs(resource_type);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at ON admin_audit_logs(created_at);

-- 7. Platform Settings Table (Key-Value configuration)
CREATE TABLE IF NOT EXISTS platform_settings (
    key VARCHAR(100) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
