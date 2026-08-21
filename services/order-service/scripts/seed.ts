import { Pool } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import { loadOrderServiceConfig } from '@apiguard/shared-config';
import { createLogger } from '@apiguard/shared-logger';

const logger = createLogger('order-service-seed');

export async function runSeeds() {
  const config = loadOrderServiceConfig();
  logger.info(`Running seeds for order_db at: ${config.DATABASE_URL.replace(/:[^:@]+@/, ':***@')}`);

  const pool = new Pool({ connectionString: config.DATABASE_URL });

  try {
    const seedFile = path.resolve(__dirname, '../migrations/002_seed_orders.sql');
    const sql = fs.readFileSync(seedFile, 'utf8');

    await pool.query(sql);
    logger.info('order_db seed data inserted successfully!');
  } catch (error) {
    logger.error('Failed to seed order_db', error);
    process.exitCode = 1;
    throw error;
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  runSeeds()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
