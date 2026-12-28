import type { Notification } from '../../domain/notification/notification.js';
import type { NotificationRepository } from '../ports/notification-repository.js';

export const NOTIFICATIONS_PAGE_SIZE = 20;

export class GetNotifications {
  constructor(private readonly notifications: NotificationRepository) {}

  async execute(userId: string): Promise<{ items: Notification[]; unread: number }> {
    const [items, unread] = await Promise.all([
      this.notifications.listForUser(userId, NOTIFICATIONS_PAGE_SIZE),
      this.notifications.unreadCount(userId),
    ]);
    return { items, unread };
  }
}
