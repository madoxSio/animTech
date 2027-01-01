import { type Notification, createNotification } from '../../domain/notification/notification.js';
import type { ActivityPlan } from '../../domain/planning/activity-plan.js';
import type { Clock } from '../ports/clock.js';
import type { EventBus } from '../ports/event-bus.js';
import type { IdGenerator } from '../ports/id-generator.js';
import type { NotificationRepository } from '../ports/notification-repository.js';

export interface PlanNotice {
  recipients: readonly string[];
  text: string;
  link: string;
}

const RECENT = 20;

export class AnnouncePlanChange {
  constructor(
    private readonly notifications: NotificationRepository,
    private readonly bus: EventBus,
    private readonly newId: IdGenerator,
    private readonly now: Clock,
  ) {}

  async execute(plan: ActivityPlan, notice?: PlanNotice): Promise<void> {
    const notifications = notice ? await this.notificationsFor(notice) : [];
    await this.notifications.saveMany(notifications);
    await this.bus.publish({ type: 'planning.changed', weekStart: plan.weekStart });
    await Promise.all(
      notifications.map((notification) => this.bus.publish({ type: 'notification.created', notification })),
    );
  }

  /** Dix retouches d'affilée ne font qu'une notification tant qu'elle n'est pas lue. */
  private async notificationsFor({ recipients, text, link }: PlanNotice): Promise<Notification[]> {
    const created = await Promise.all(
      recipients.map(async (userId) => {
        const notification = createNotification({
          id: this.newId(),
          userId,
          kind: 'planning',
          text,
          link,
          createdAt: this.now(),
        });
        const recent = await this.notifications.listForUser(userId, RECENT);
        const known = recent.some((n) => n.readAt === null && n.text === notification.text);
        return known ? [] : [notification];
      }),
    );
    return created.flat();
  }
}
