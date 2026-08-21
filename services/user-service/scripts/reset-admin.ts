import { Pool } from 'pg';
import * as bcrypt from 'bcryptjs';
import { loadUserServiceConfig } from '@apiguard/shared-config';

async function resetAdminPassword() {
  const config = loadUserServiceConfig();
  const pool = new Pool({ connectionString: config.DATABASE_URL });
  const hash = await bcrypt.hash('Password123!', 10);
  await pool.query('UPDATE users SET password_hash = $1 WHERE email = $2', [hash, 'admin@apiguard.dev']);
  console.log('Admin password successfully updated in user_db to Password123!');
  await pool.end();
}

resetAdminPassword().catch(console.error);
