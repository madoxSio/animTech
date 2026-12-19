import type { FastifyPluginAsync } from 'fastify';
import type { GetHealth } from '../../../application/use-cases/get-health.js';

export function healthRoutes(getHealth: GetHealth): FastifyPluginAsync {
  return async (app) => {
    app.get('/health', async (_request, reply) => {
      const report = await getHealth.execute();
      return reply.code(report.status === 'ok' ? 200 : 503).send(report);
    });
  };
}
