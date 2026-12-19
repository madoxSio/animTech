import { loadEnv } from './config/env.js';
import { loadFixtures } from './infrastructure/fixtures/load-fixtures.js';
import { migrate } from './infrastructure/postgres/migrate.js';
import { createPgPool } from './infrastructure/postgres/pool.js';
import { ScryptPasswordHasher } from './infrastructure/security/scrypt-password-hasher.js';

const env = loadEnv();
const pool = createPgPool(env.DATABASE_URL);

try {
  await migrate(pool);
  await loadFixtures(pool, new ScryptPasswordHasher());
  console.error(
    'Fixtures chargées : direction@animtech.test / Direction123!, lea@animtech.test / Animateur123!',
  );
} finally {
  await pool.end();
}
