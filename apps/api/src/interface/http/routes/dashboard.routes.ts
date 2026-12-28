import type { FastifyPluginAsync } from 'fastify';
import type { Authenticate } from '../../../application/use-cases/authenticate.js';
import type { GetDashboard } from '../../../application/use-cases/get-dashboard.js';
import { requireAuth } from '../plugins/auth.js';
import { toDashboardSnapshot } from '../presenters.js';

export function dashboardRoutes(deps: {
  getDashboard: GetDashboard;
  authenticate: Authenticate;
}): FastifyPluginAsync {
  return async (app) => {
    app.get('/dashboard', { preHandler: requireAuth(deps.authenticate, ['direction']) }, async () =>
      toDashboardSnapshot(await deps.getDashboard.execute()),
    );
  };
}
