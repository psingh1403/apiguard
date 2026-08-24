import { Pool } from 'pg';

describe('Database-per-Service Architecture: Strict Isolation & Security Boundary Tests', () => {
  const host = process.env.POSTGRES_HOST || 'localhost';
  const port = parseInt(process.env.POSTGRES_PORT || '5432', 10);

  it('1. User Service User (user_svc_user) can access user_db but is denied access to product_db, order_db, and api_management_db', async () => {
    // Should succeed on user_db
    const userPool = new Pool({
      host,
      port,
      user: 'user_svc_user',
      password: 'user_svc_pass_123',
      database: 'user_db',
    });
    const userDbRes = await userPool.query('SELECT current_database(), current_user');
    expect(userDbRes.rows[0].current_database).toBe('user_db');
    expect(userDbRes.rows[0].current_user).toBe('user_svc_user');
    await userPool.end();

    // Must FAIL on product_db
    const invalidProductPool = new Pool({
      host,
      port,
      user: 'user_svc_user',
      password: 'user_svc_pass_123',
      database: 'product_db',
    });
    await expect(invalidProductPool.query('SELECT 1')).rejects.toThrow();
    await invalidProductPool.end().catch(() => {});

    // Must FAIL on order_db
    const invalidOrderPool = new Pool({
      host,
      port,
      user: 'user_svc_user',
      password: 'user_svc_pass_123',
      database: 'order_db',
    });
    await expect(invalidOrderPool.query('SELECT 1')).rejects.toThrow();
    await invalidOrderPool.end().catch(() => {});

    // Must FAIL on api_management_db
    const invalidApiMgmtPool = new Pool({
      host,
      port,
      user: 'user_svc_user',
      password: 'user_svc_pass_123',
      database: 'api_management_db',
    });
    await expect(invalidApiMgmtPool.query('SELECT 1')).rejects.toThrow();
    await invalidApiMgmtPool.end().catch(() => {});
  });

  it('2. Product Service User (product_svc_user) can access product_db but is denied access to user_db, order_db, and api_management_db', async () => {
    // Should succeed on product_db
    const productPool = new Pool({
      host,
      port,
      user: 'product_svc_user',
      password: 'product_svc_pass_123',
      database: 'product_db',
    });
    const productDbRes = await productPool.query('SELECT current_database(), current_user');
    expect(productDbRes.rows[0].current_database).toBe('product_db');
    expect(productDbRes.rows[0].current_user).toBe('product_svc_user');
    await productPool.end();

    // Must FAIL on user_db
    const invalidUserPool = new Pool({
      host,
      port,
      user: 'product_svc_user',
      password: 'product_svc_pass_123',
      database: 'user_db',
    });
    await expect(invalidUserPool.query('SELECT 1')).rejects.toThrow();
    await invalidUserPool.end().catch(() => {});

    // Must FAIL on order_db
    const invalidOrderPool = new Pool({
      host,
      port,
      user: 'product_svc_user',
      password: 'product_svc_pass_123',
      database: 'order_db',
    });
    await expect(invalidOrderPool.query('SELECT 1')).rejects.toThrow();
    await invalidOrderPool.end().catch(() => {});

    // Must FAIL on api_management_db
    const invalidApiMgmtPool = new Pool({
      host,
      port,
      user: 'product_svc_user',
      password: 'product_svc_pass_123',
      database: 'api_management_db',
    });
    await expect(invalidApiMgmtPool.query('SELECT 1')).rejects.toThrow();
    await invalidApiMgmtPool.end().catch(() => {});
  });

  it('3. Order Service User (order_svc_user) can access order_db but is denied access to user_db, product_db, and api_management_db', async () => {
    // Should succeed on order_db
    const orderPool = new Pool({
      host,
      port,
      user: 'order_svc_user',
      password: 'order_svc_pass_123',
      database: 'order_db',
    });
    const orderDbRes = await orderPool.query('SELECT current_database(), current_user');
    expect(orderDbRes.rows[0].current_database).toBe('order_db');
    expect(orderDbRes.rows[0].current_user).toBe('order_svc_user');
    await orderPool.end();

    // Must FAIL on user_db
    const invalidUserPool = new Pool({
      host,
      port,
      user: 'order_svc_user',
      password: 'order_svc_pass_123',
      database: 'user_db',
    });
    await expect(invalidUserPool.query('SELECT 1')).rejects.toThrow();
    await invalidUserPool.end().catch(() => {});

    // Must FAIL on product_db
    const invalidProductPool = new Pool({
      host,
      port,
      user: 'order_svc_user',
      password: 'order_svc_pass_123',
      database: 'product_db',
    });
    await expect(invalidProductPool.query('SELECT 1')).rejects.toThrow();
    await invalidProductPool.end().catch(() => {});

    // Must FAIL on api_management_db
    const invalidApiMgmtPool = new Pool({
      host,
      port,
      user: 'order_svc_user',
      password: 'order_svc_pass_123',
      database: 'api_management_db',
    });
    await expect(invalidApiMgmtPool.query('SELECT 1')).rejects.toThrow();
    await invalidApiMgmtPool.end().catch(() => {});
  });

  it('4. API Management User (api_mgmt_user) can access api_management_db but is denied access to user_db, product_db, and order_db', async () => {
    // Should succeed on api_management_db
    const apiMgmtPool = new Pool({
      host,
      port,
      user: 'api_mgmt_user',
      password: 'api_mgmt_pass_123',
      database: 'api_management_db',
    });
    const apiMgmtDbRes = await apiMgmtPool.query('SELECT current_database(), current_user');
    expect(apiMgmtDbRes.rows[0].current_database).toBe('api_management_db');
    expect(apiMgmtDbRes.rows[0].current_user).toBe('api_mgmt_user');
    await apiMgmtPool.end();

    // Must FAIL on user_db
    const invalidUserPool = new Pool({
      host,
      port,
      user: 'api_mgmt_user',
      password: 'api_mgmt_pass_123',
      database: 'user_db',
    });
    await expect(invalidUserPool.query('SELECT 1')).rejects.toThrow();
    await invalidUserPool.end().catch(() => {});

    // Must FAIL on product_db
    const invalidProductPool = new Pool({
      host,
      port,
      user: 'api_mgmt_user',
      password: 'api_mgmt_pass_123',
      database: 'product_db',
    });
    await expect(invalidProductPool.query('SELECT 1')).rejects.toThrow();
    await invalidProductPool.end().catch(() => {});

    // Must FAIL on order_db
    const invalidOrderPool = new Pool({
      host,
      port,
      user: 'api_mgmt_user',
      password: 'api_mgmt_pass_123',
      database: 'order_db',
    });
    await expect(invalidOrderPool.query('SELECT 1')).rejects.toThrow();
    await invalidOrderPool.end().catch(() => {});
  });

  it('5. Schema and seed validation: Tables belong strictly to their owning databases', async () => {
    const adminPool = new Pool({
      host,
      port,
      user: 'postgres',
      password: 'postgres',
      database: 'postgres',
    });

    const userDbTables = await new Pool({ host, port, user: 'postgres', password: 'postgres', database: 'user_db' })
      .query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
    const userTableNames = userDbTables.rows.map((r) => r.tablename).sort();
    expect(userTableNames).toEqual([
      'email_verification_tokens',
      'login_attempts',
      'notification_preferences',
      'password_reset_tokens',
      'refresh_tokens',
      'roles',
      'user_activity_logs',
      'user_preferences',
      'user_roles',
      'users',
    ]);

    const productDbTables = await new Pool({ host, port, user: 'postgres', password: 'postgres', database: 'product_db' })
      .query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
    const productTableNames = productDbTables.rows.map((r) => r.tablename).sort();
    expect(productTableNames).toEqual(['categories', 'inventory', 'product_prices', 'products']);

    const orderDbTables = await new Pool({ host, port, user: 'postgres', password: 'postgres', database: 'order_db' })
      .query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
    const orderTableNames = orderDbTables.rows.map((r) => r.tablename).sort();
    expect(orderTableNames).toEqual(['order_items', 'order_status_history', 'orders']);

    const apiMgmtDbTables = await new Pool({ host, port, user: 'postgres', password: 'postgres', database: 'api_management_db' })
      .query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
    const apiMgmtTableNames = apiMgmtDbTables.rows.map((r) => r.tablename).sort();
    expect(apiMgmtTableNames).toEqual([
      'admin_audit_logs',
      'alert_incidents',
      'alert_rules',
      'api_keys',
      'api_policies',
      'api_versions',
      'apis',
      'consumers',
      'platform_settings',
      'rate_limit_policies',
      'routes',
      'services',
    ]);

    await adminPool.end();
  });
});
