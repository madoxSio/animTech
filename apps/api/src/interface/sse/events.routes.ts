import type { FastifyPluginAsync } from 'fastify';
import type { Authenticate } from '../../application/use-cases/authenticate.js';
import type { GetDashboard } from '../../application/use-cases/get-dashboard.js';
import type { GetNotifications } from '../../application/use-cases/get-notifications.js';
import type { ListNews } from '../../application/use-cases/list-news.js';
import type { TrackConnection } from '../../application/use-cases/track-connection.js';
import { requireAuth } from '../http/plugins/auth.js';
import { toDashboardSnapshot, toNewsItem, toNotificationItem } from '../http/presenters.js';
import type { SseHub } from './sse-hub.js';
import { openSseStream } from './sse-stream.js';

export interface EventsRoutesDeps {
  hub: SseHub;
  authenticate: Authenticate;
  listNews: ListNews;
  getNotifications: GetNotifications;
  getDashboard: GetDashboard;
  trackConnection: TrackConnection;
  onError: (error: unknown) => void;
}

export function eventsRoutes(deps: EventsRoutesDeps): FastifyPluginAsync {
  return async (app) => {
    app.get('/events', { preHandler: requireAuth(deps.authenticate) }, async (request, reply) => {
      const user = request.user!;
      const client = openSseStream(reply, user, () => {
        deps.hub.remove(client);
        deps.trackConnection.disconnect(user).catch(deps.onError);
      });
      deps.hub.add(client);

      try {
        await deps.trackConnection.connect(user);
        const [news, notifications] = await Promise.all([
          deps.listNews.execute(),
          deps.getNotifications.execute(user.id),
        ]);
        client.send('news:snapshot', news.map(toNewsItem));
        client.send('notifications:snapshot', {
          items: notifications.items.map(toNotificationItem),
          unread: notifications.unread,
        });
        if (user.role === 'direction') {
          client.send('dashboard', toDashboardSnapshot(await deps.getDashboard.execute()));
        }
      } catch (error) {
        deps.onError(error);
      }
    });
  };
}
