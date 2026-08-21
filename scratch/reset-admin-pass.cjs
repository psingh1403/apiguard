const { Pool } = require('./services/user-service/node_modules/pg');
const bcrypt = require('./services/user-service/node_modules/bcrypt');

async function fix() {
  const pool = new Pool({
    connectionString: 'postgresql://user_svc_user:user_svc_pass@localhost:5432/user_db?schema=public',
  });
  const hash = await bcrypt.hash('Password123!', 10);
  await pool.query('UPDATE users SET password_hash = $1 WHERE email = $2', [hash, 'admin@apiguard.dev']);
  console.log('Admin password reset to Password123! with hash:', hash);
  await pool.end();
}

fix().catch(console.error);
