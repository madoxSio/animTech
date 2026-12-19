import type { FastifyPluginAsync } from 'fastify';
import type { Authenticate } from '../../../application/use-cases/authenticate.js';
import type { ListActivities } from '../../../application/use-cases/list-activities.js';
import { requireAuth } from '../plugins/auth.js';
import { toActivitySummary } from '../presenters.js';

export function activityRoutes(deps: {
  listActivities: ListActivities;
  authenticate: Authenticate;
}): FastifyPluginAsync {
  return async (app) => {
    app.get('/activities', { preHandler: requireAuth(deps.authenticate) }, async () => {
      const activities = await deps.listActivities.execute();
      return activities.map(toActivitySummary);
    });
  };
}
