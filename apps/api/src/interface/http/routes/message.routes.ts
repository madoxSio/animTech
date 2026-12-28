import type { FastifyPluginAsync } from 'fastify';
import type { Authenticate } from '../../../application/use-cases/authenticate.js';
import type { GetMessageImage } from '../../../application/use-cases/get-message-image.js';
import { isUuid } from '../../validation.js';
import { requireAuth } from '../plugins/auth.js';

export function messageRoutes(deps: {
  getMessageImage: GetMessageImage;
  authenticate: Authenticate;
}): FastifyPluginAsync {
  return async (app) => {
    app.get<{ Params: { id: string } }>(
      '/messages/:id/image',
      { preHandler: requireAuth(deps.authenticate) },
      async (request, reply) => {
        const notFound = () =>
          reply.code(404).send({ error: 'IMAGE_NOT_FOUND', message: 'Image introuvable' });
        if (!isUuid(request.params.id)) return notFound();

        const result = await deps.getMessageImage.execute(request.user!, request.params.id);
        if (!result.ok) {
          if (result.error === 'IMAGE_NOT_FOUND') return notFound();
          return reply.code(403).send({ error: result.error, message: 'Accès refusé' });
        }
        return reply
          .header('content-type', result.value.mime)
          .header('cache-control', 'private, max-age=31536000, immutable')
          .header('x-content-type-options', 'nosniff')
          .header('content-disposition', 'inline')
          .send(Buffer.from(result.value.bytes));
      },
    );
  };
}
