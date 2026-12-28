import type { Notification } from '../../domain/notification/notification.js';

export interface NotificationRepository {
  saveMany(notifications: readonly Notification[]): Promise<void>;
  listForUser(userId: string, limit: number): Promise<Notification[]>;
  unreadCount(userId: string): Promise<number>;
  markAllRead(userId: string, at: Date): Promise<void>;
}
