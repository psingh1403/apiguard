import { Pool } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import { loadApiManagementConfig } from '@apiguard/shared-config';
import { createLogger } from '@apiguard/shared-logger';

const logger = createLogger('api-management-service-seed');

export async function runSeeds() {
  const config = loadApiManagementConfig();
  logger.info(`Running seeds for api_management_db at: ${config.DATABASE_URL.replace(/:[^:@]+@/, ':***@')}`);

  const pool = new Pool({ connectionString: config.DATABASE_URL });

  try {
    const migrationsDir = path.resolve(__dirname, '../migrations');
    const files = fs.readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql') && f.includes('seed'))
      .sort();

    for (const file of files) {
      logger.info(`Executing seed: ${file}`);
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await pool.query(sql);
    }
    logger.info('api_management_db seed data inserted successfully!');
  } catch (error) {
    logger.error('Failed to seed api_management_db', error);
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
