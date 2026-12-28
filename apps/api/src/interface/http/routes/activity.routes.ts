import type { FastifyPluginAsync } from 'fastify';
import type { Authenticate } from '../../../application/use-cases/authenticate.js';
import type { GetActivity } from '../../../application/use-cases/get-activity.js';
import type { ListActivities } from '../../../application/use-cases/list-activities.js';
import { isUuid } from '../../validation.js';
import { requireAuth } from '../plugins/auth.js';
import { toActivitySummary } from '../presenters.js';

export function activityRoutes(deps: {
  listActivities: ListActivities;
  getActivity: GetActivity;
  authenticate: Authenticate;
}): FastifyPluginAsync {
  return async (app) => {
    app.addHook('preHandler', requireAuth(deps.authenticate));

    app.get('/activities', async () => {
      const activities = await deps.listActivities.execute();
      return activities.map(toActivitySummary);
    });

    app.get<{ Params: { id: string } }>('/activities/:id', async (request, reply) => {
      const activity = isUuid(request.params.id) ? await deps.getActivity.execute(request.params.id) : null;
      if (!activity) return reply.code(404).send({ error: 'NOT_FOUND', message: 'Activité introuvable' });
      return toActivitySummary(activity);
    });
  };
}
