import { Pool } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import { loadProductServiceConfig } from '@apiguard/shared-config';
import { createLogger } from '@apiguard/shared-logger';

const logger = createLogger('product-service-seed');

export async function runSeeds() {
  const config = loadProductServiceConfig();
  logger.info(`Running seeds for product_db at: ${config.DATABASE_URL.replace(/:[^:@]+@/, ':***@')}`);

  const pool = new Pool({ connectionString: config.DATABASE_URL });

  try {
    const seedFile = path.resolve(__dirname, '../migrations/002_seed_products.sql');
    const sql = fs.readFileSync(seedFile, 'utf8');

    await pool.query(sql);
    logger.info('product_db seed data inserted successfully!');
  } catch (error) {
    logger.error('Failed to seed product_db', error);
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
