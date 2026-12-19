import { GetHealth } from './application/use-cases/get-health.js';
import { loadEnv } from './config/env.js';
import { migrate } from './infrastructure/postgres/migrate.js';
import { createPgPool } from './infrastructure/postgres/pool.js';
import { PostgresHealthProbe } from './infrastructure/postgres/postgres-health-probe.js';
import { createRedis } from './infrastructure/redis/client.js';
import { RedisHealthProbe } from './infrastructure/redis/redis-health-probe.js';
import { buildHttpServer } from './interface/http/server.js';

async function main(): Promise<void> {
  const env = loadEnv();

  const pool = createPgPool(env.DATABASE_URL);
  const applied = await migrate(pool);
  const redis = createRedis(env.REDIS_URL);
  await redis.connect();

  const getHealth = new GetHealth([new PostgresHealthProbe(pool), new RedisHealthProbe(redis)], () =>
    process.uptime(),
  );

  const app = buildHttpServer({ getHealth, logLevel: env.LOG_LEVEL });
  if (applied.length > 0) app.log.info({ applied }, 'migrations appliquées');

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
