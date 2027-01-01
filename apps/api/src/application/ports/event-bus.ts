import type { News } from '../../domain/news/news.js';
import type { Notification } from '../../domain/notification/notification.js';

export type AppEvent =
  | { type: 'news.published'; news: News }
  | { type: 'notification.created'; notification: Notification }
  | { type: 'notifications.read'; userId: string }
  | { type: 'planning.changed'; weekStart: string }
  | { type: 'dashboard.stale' }
  | { type: 'infirmary.changed' };

export interface EventBus {
  publish(event: AppEvent): Promise<void>;
  subscribe(handler: (event: AppEvent) => void): () => void;
}
