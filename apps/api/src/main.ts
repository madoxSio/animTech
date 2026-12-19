import { Authenticate } from './application/use-cases/authenticate.js';
import { GetHealth } from './application/use-cases/get-health.js';
import { ListActivities } from './application/use-cases/list-activities.js';
import { Login } from './application/use-cases/login.js';
import { loadEnv } from './config/env.js';
import { isDatabaseEmpty, loadFixtures } from './infrastructure/fixtures/load-fixtures.js';
import { migrate } from './infrastructure/postgres/migrate.js';
import { PgActivityRepository } from './infrastructure/postgres/pg-activity-repository.js';
import { PgUserRepository } from './infrastructure/postgres/pg-user-repository.js';
import { createPgPool } from './infrastructure/postgres/pool.js';
import { PostgresHealthProbe } from './infrastructure/postgres/postgres-health-probe.js';
import { createRedis } from './infrastructure/redis/client.js';
import { RedisHealthProbe } from './infrastructure/redis/redis-health-probe.js';
import { JoseTokenService } from './infrastructure/security/jose-token-service.js';
import { ScryptPasswordHasher } from './infrastructure/security/scrypt-password-hasher.js';
import { buildHttpServer } from './interface/http/server.js';

async function main(): Promise<void> {
  const env = loadEnv();

  const pool = createPgPool(env.DATABASE_URL);
  const applied = await migrate(pool);
  const redis = createRedis(env.REDIS_URL);
  await redis.connect();

  const users = new PgUserRepository(pool);
  const activities = new PgActivityRepository(pool);
  const tokens = new JoseTokenService(env.JWT_SECRET, env.SESSION_TTL_SECONDS);
  const hasher = new ScryptPasswordHasher();
  const seeded = env.SEED_ON_START && (await isDatabaseEmpty(pool));
  if (seeded) await loadFixtures(pool, hasher);

  const app = buildHttpServer({
    logLevel: env.LOG_LEVEL,
    cookieSecure: env.COOKIE_SECURE,
    sessionTtlSeconds: env.SESSION_TTL_SECONDS,
    getHealth: new GetHealth([new PostgresHealthProbe(pool), new RedisHealthProbe(redis)], () =>
      process.uptime(),
    ),
    login: new Login(users, hasher, tokens),
    authenticate: new Authenticate(tokens, users),
    listActivities: new ListActivities(activities),
  });
  if (applied.length > 0) app.log.info({ applied }, 'migrations appliquées');
  if (seeded) app.log.info('base vide : fixtures chargées');

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, 'arrêt en cours');
    await app.close();
    await Promise.allSettled([pool.end(), redis.quit()]);
    process.exit(0);
  };
  process.once('SIGTERM', () => void shutdown('SIGTERM'));
  process.once('SIGINT', () => void shutdown('SIGINT'));

  await app.listen({ host: '0.0.0.0', port: env.API_PORT });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
