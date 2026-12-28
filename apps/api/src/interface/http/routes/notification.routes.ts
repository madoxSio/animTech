import type { FastifyPluginAsync } from 'fastify';
import type { Authenticate } from '../../../application/use-cases/authenticate.js';
import type { GetNotifications } from '../../../application/use-cases/get-notifications.js';
import type { MarkNotificationsRead } from '../../../application/use-cases/mark-notifications-read.js';
import { requireAuth } from '../plugins/auth.js';
import { toNotificationItem } from '../presenters.js';

export function notificationRoutes(deps: {
  getNotifications: GetNotifications;
  markNotificationsRead: MarkNotificationsRead;
  authenticate: Authenticate;
}): FastifyPluginAsync {
  return async (app) => {
    app.addHook('preHandler', requireAuth(deps.authenticate));

    app.get('/notifications', async (request) => {
      const { items, unread } = await deps.getNotifications.execute(request.user!.id);
      return { items: items.map(toNotificationItem), unread };
    });

    app.post('/notifications/read', async (request, reply) => {
      await deps.markNotificationsRead.execute(request.user!.id);
      return reply.code(204).send();
    });
  };
}
