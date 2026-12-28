import type { NotificationRepository } from '../application/ports/notification-repository.js';
import type { Notification } from '../domain/notification/notification.js';

export class InMemoryNotificationRepository implements NotificationRepository {
  items: Notification[] = [];

  async saveMany(notifications: readonly Notification[]) {
    this.items.push(...notifications);
  }

  async listForUser(userId: string, limit: number) {
    return this.items
      .filter((n) => n.userId === userId)
      .slice(-limit)
      .reverse();
  }

  async unreadCount(userId: string) {
    return this.items.filter((n) => n.userId === userId && !n.readAt).length;
  }

  async markAllRead(userId: string, at: Date) {
    this.items = this.items.map((n) => (n.userId === userId && !n.readAt ? { ...n, readAt: at } : n));
  }
}
