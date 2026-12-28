import type { FastifyPluginAsync } from 'fastify';
import type { Authenticate } from '../../../application/use-cases/authenticate.js';
import type { ListChildren } from '../../../application/use-cases/list-children.js';
import { requireAuth } from '../plugins/auth.js';
import { toChildOption } from '../presenters.js';

export function childRoutes(deps: {
  listChildren: ListChildren;
  authenticate: Authenticate;
}): FastifyPluginAsync {
  return async (app) => {
    app.addHook('preHandler', requireAuth(deps.authenticate));

    app.get('/children', async () => {
      const today = new Date();
      const children = await deps.listChildren.execute();
      return children.map((c) => toChildOption(c, today));
    });
  };
}
