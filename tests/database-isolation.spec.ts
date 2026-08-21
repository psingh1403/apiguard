import { Pool } from 'pg';

describe('Database-per-Service Architecture: Strict Isolation & Security Boundary Tests', () => {
  const host = process.env.POSTGRES_HOST || 'localhost';
  const port = parseInt(process.env.POSTGRES_PORT || '5432', 10);

  it('1. User Service User (user_svc_user) can access user_db but is denied access to product_db and order_db', async () => {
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
  });

  it('2. Product Service User (product_svc_user) can access product_db but is denied access to user_db and order_db', async () => {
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
  });

  it('3. Order Service User (order_svc_user) can access order_db but is denied access to user_db and product_db', async () => {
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
  });

  it('4. Schema and seed validation: Tables belong strictly to their owning databases', async () => {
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
    expect(userTableNames).toEqual(['login_attempts', 'refresh_tokens', 'roles', 'user_roles', 'users']);

    const productDbTables = await new Pool({ host, port, user: 'postgres', password: 'postgres', database: 'product_db' })
      .query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
    const productTableNames = productDbTables.rows.map((r) => r.tablename).sort();
    expect(productTableNames).toEqual(['categories', 'inventory', 'product_prices', 'products']);

    const orderDbTables = await new Pool({ host, port, user: 'postgres', password: 'postgres', database: 'order_db' })
      .query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
    const orderTableNames = orderDbTables.rows.map((r) => r.tablename).sort();
    expect(orderTableNames).toEqual(['order_items', 'order_status_history', 'orders']);

    await adminPool.end();
  });
});
