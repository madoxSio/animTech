import type { FastifyPluginAsync } from 'fastify';
import type { Authenticate } from '../../../application/use-cases/authenticate.js';
import type { GetActivity } from '../../../application/use-cases/get-activity.js';
import type { ListCandidates } from '../../../application/use-cases/list-candidates.js';
import type { ListActivities } from '../../../application/use-cases/list-activities.js';
import { isUuid } from '../../validation.js';
import { requireAuth } from '../plugins/auth.js';
import { toActivitySummary, toCandidate } from '../presenters.js';

export function activityRoutes(deps: {
  listActivities: ListActivities;
  getActivity: GetActivity;
  listCandidates: ListCandidates;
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

    app.get<{ Params: { id: string } }>('/activities/:id/candidates', async (request, reply) => {
      const { id } = request.params;
      const candidates = isUuid(id) ? await deps.listCandidates.execute(id) : null;
      if (!candidates) return reply.code(404).send({ error: 'NOT_FOUND', message: 'Activité introuvable' });
      const today = new Date();
      return candidates.map((c) => toCandidate(c, today));
    });
  };
}
