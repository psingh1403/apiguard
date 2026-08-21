import { Pool } from 'pg';
import * as fs from 'fs';
import * as path from 'path';
import { loadUserServiceConfig } from '@apiguard/shared-config';
import { createLogger } from '@apiguard/shared-logger';

const logger = createLogger('user-service-migration');

export async function runMigrations() {
  const config = loadUserServiceConfig();
  logger.info(`Running migrations for user_db at: ${config.DATABASE_URL.replace(/:[^:@]+@/, ':***@')}`);

  const pool = new Pool({ connectionString: config.DATABASE_URL });

  try {
    const migrationsDir = path.resolve(__dirname, '../migrations');
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql') && !f.includes('seed'))
      .sort();

    for (const file of files) {
      logger.info(`Executing migration: ${file}`);
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await pool.query(sql);
    }

    logger.info('user_db migrations executed successfully!');
  } catch (error) {
    logger.error('Failed to run user_db migrations', error);
    process.exitCode = 1;
    throw error;
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  runMigrations()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
