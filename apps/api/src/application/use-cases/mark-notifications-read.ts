import type { Clock } from '../ports/clock.js';
import type { EventBus } from '../ports/event-bus.js';
import type { NotificationRepository } from '../ports/notification-repository.js';

export class MarkNotificationsRead {
  constructor(
    private readonly notifications: NotificationRepository,
    private readonly bus: EventBus,
    private readonly now: Clock,
  ) {}

  async execute(userId: string): Promise<void> {
    await this.notifications.markAllRead(userId, this.now());
    await this.bus.publish({ type: 'notifications.read', userId });
  }
}
