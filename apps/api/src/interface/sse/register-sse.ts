import type { EventBus } from '../../application/ports/event-bus.js';
import type { GetDashboard } from '../../application/use-cases/get-dashboard.js';
import { toDashboardSnapshot, toNewsItem, toNotificationItem } from '../http/presenters.js';
import type { SseHub } from './sse-hub.js';

const DASHBOARD_THROTTLE_MS = 300;

export function forwardEventsToSse(
  bus: EventBus,
  hub: SseHub,
  getDashboard: GetDashboard,
  onError: (error: unknown) => void,
): () => void {
  let dashboardTimer: NodeJS.Timeout | null = null;

  const refreshDashboard = () => {
    dashboardTimer = null;
    if (!hub.hasRole('direction')) return;
    getDashboard
      .execute()
      .then((dashboard) => hub.toRole('direction', 'dashboard', toDashboardSnapshot(dashboard)))
      .catch(onError);
  };

  return bus.subscribe((event) => {
    switch (event.type) {
      case 'news.published':
        return hub.toAll('news', toNewsItem(event.news));
      case 'notification.created':
        return hub.toUser(event.notification.userId, 'notification', toNotificationItem(event.notification));
      case 'notifications.read':
        return hub.toUser(event.userId, 'notifications:read', {});
      case 'planning.changed':
        return hub.toAll('planning:changed', { weekStart: event.weekStart });
      case 'infirmary.changed':
        return hub.toAll('infirmary:changed', {});
      case 'dashboard.stale':
        dashboardTimer ??= setTimeout(refreshDashboard, DASHBOARD_THROTTLE_MS);
    }
  });
}
