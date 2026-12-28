import { PublishNewsRequestSchema } from '@animtech/shared';
import type { FastifyPluginAsync } from 'fastify';
import type { Authenticate } from '../../../application/use-cases/authenticate.js';
import type { ListNews } from '../../../application/use-cases/list-news.js';
import type { PublishNews } from '../../../application/use-cases/publish-news.js';
import { requireAuth } from '../plugins/auth.js';
import { toNewsItem } from '../presenters.js';

export function newsRoutes(deps: {
  listNews: ListNews;
  publishNews: PublishNews;
  authenticate: Authenticate;
}): FastifyPluginAsync {
  return async (app) => {
    app.get('/news', { preHandler: requireAuth(deps.authenticate) }, async () => {
      const news = await deps.listNews.execute();
      return news.map(toNewsItem);
    });

    app.post(
      '/news',
      { preHandler: requireAuth(deps.authenticate, ['direction']) },
      async (request, reply) => {
        const body = PublishNewsRequestSchema.safeParse(request.body);
        if (!body.success)
          return reply.code(400).send({ error: 'INVALID_BODY', message: 'Titre et texte requis' });

        const result = await deps.publishNews.execute(request.user!, body.data);
        if (!result.ok) {
          const status = result.error === 'FORBIDDEN' ? 403 : 400;
          return reply.code(status).send({ error: result.error, message: 'Publication refusée' });
        }
        return reply.code(201).send(toNewsItem(result.value));
      },
    );
  };
}
