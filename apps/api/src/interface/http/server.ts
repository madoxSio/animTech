import Fastify, { type FastifyInstance } from 'fastify';
import type { GetHealth } from '../../application/use-cases/get-health.js';
import { healthRoutes } from './routes/health.routes.js';

export interface HttpDeps {
  getHealth: GetHealth;
  logLevel: string;
}

export function buildHttpServer(deps: HttpDeps): FastifyInstance {
  const app = Fastify({ logger: { level: deps.logLevel } });
  app.register(healthRoutes(deps.getHealth), { prefix: '/api' });
  return app;
}
