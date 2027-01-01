import { AddFollowUpRequestSchema, InfirmaryInfoSchema, RecordCareRequestSchema } from '@animtech/shared';
import type { FastifyPluginAsync } from 'fastify';
import type { AddFollowUp } from '../../../application/use-cases/add-follow-up.js';
import type { Authenticate } from '../../../application/use-cases/authenticate.js';
import type { GetInfirmary } from '../../../application/use-cases/get-infirmary.js';
import type { RecordCare } from '../../../application/use-cases/record-care.js';
import type { UpdateInfirmaryInfo } from '../../../application/use-cases/update-infirmary-info.js';
import { isUuid } from '../../validation.js';
import { requireAuth } from '../plugins/auth.js';
import { toInfirmarySnapshot } from '../presenters.js';

export interface InfirmaryRoutesDeps {
  getInfirmary: GetInfirmary;
  recordCare: RecordCare;
  addFollowUp: AddFollowUp;
  updateInfirmaryInfo: UpdateInfirmaryInfo;
  authenticate: Authenticate;
}

const invalidBody = { error: 'INVALID_BODY', message: 'Informations manquantes ou invalides' };

export function infirmaryRoutes(deps: InfirmaryRoutesDeps): FastifyPluginAsync {
  return async (app) => {
    app.addHook('preHandler', requireAuth(deps.authenticate));
    app.addHook('onSend', async (_request, reply) => {
      reply.header('Cache-Control', 'no-store');
    });

    app.get('/infirmary', async (request) =>
      toInfirmarySnapshot(await deps.getInfirmary.execute(request.user!)),
    );

    app.post('/infirmary/records', async (request, reply) => {
      const body = RecordCareRequestSchema.safeParse(request.body);
      if (!body.success) return reply.code(400).send(invalidBody);
      const result = await deps.recordCare.execute(request.user!, body.data);
      if (!result.ok) return reply.code(400).send({ error: result.error, message: 'Passage refusé' });
      return reply.code(201).send({ id: result.value.id });
    });

    app.post<{ Params: { id: string } }>('/infirmary/records/:id/follow-ups', async (request, reply) => {
      const body = AddFollowUpRequestSchema.safeParse(request.body);
      if (!body.success) return reply.code(400).send(invalidBody);
      const notFound = { error: 'RECORD_NOT_FOUND', message: 'Passage introuvable' };
      if (!isUuid(request.params.id)) return reply.code(404).send(notFound);
      const result = await deps.addFollowUp.execute(request.user!, request.params.id, body.data);
      if (!result.ok) {
        if (result.error === 'RECORD_NOT_FOUND') return reply.code(404).send(notFound);
        return reply.code(400).send({ error: result.error, message: 'Suivi refusé' });
      }
      return reply.code(204).send();
    });

    app.put(
      '/infirmary/info',
      { preHandler: requireAuth(deps.authenticate, ['direction']) },
      async (request, reply) => {
        const body = InfirmaryInfoSchema.safeParse(request.body);
        if (!body.success) return reply.code(400).send(invalidBody);
        const result = await deps.updateInfirmaryInfo.execute(request.user!, body.data);
        if (!result.ok) {
          const status = result.error === 'FORBIDDEN' ? 403 : 400;
          return reply.code(status).send({ error: result.error, message: 'Modification refusée' });
        }
        return reply.code(204).send();
      },
    );
  };
}
