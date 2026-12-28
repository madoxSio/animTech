import { createNotification } from '../../domain/notification/notification.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityRepository } from '../ports/activity-repository.js';
import type { ChildRepository } from '../ports/child-repository.js';
import type { Clock } from '../ports/clock.js';
import type { EventBus } from '../ports/event-bus.js';
import type { FollowerRepository } from '../ports/follower-repository.js';
import type { IdGenerator } from '../ports/id-generator.js';
import type { NotificationRepository } from '../ports/notification-repository.js';
import type { PresenceStore } from '../ports/presence-store.js';

export type RoomActivity =
  | { kind: 'presence'; activityId: string }
  | { kind: 'message'; activityId: string; actor: User; content: string }
  | {
      kind: 'enrollment';
      activityId: string;
      actor: User;
      change: 'enrolled' | 'unenrolled';
      childId: string;
    };

export class ReportRoomActivity {
  constructor(
    private readonly activities: ActivityRepository,
    private readonly children: ChildRepository,
    private readonly followers: FollowerRepository,
    private readonly presence: PresenceStore,
    private readonly notifications: NotificationRepository,
    private readonly bus: EventBus,
    private readonly newId: IdGenerator,
    private readonly now: Clock,
  ) {}

  async execute(event: RoomActivity): Promise<void> {
    if (event.kind !== 'presence') await this.notifyAbsentFollowers(event);
    await this.bus.publish({ type: 'dashboard.stale' });
  }

  private async notifyAbsentFollowers(event: Exclude<RoomActivity, { kind: 'presence' }>): Promise<void> {
    const [activity, followers, present] = await Promise.all([
      this.activities.findById(event.activityId),
      this.followers.followers(event.activityId),
      this.presence.members(event.activityId),
    ]);
    if (!activity) return;

    const recipients = followers.filter((id) => id !== event.actor.id && !present.includes(id));
    if (recipients.length === 0) return;

    let text = `${event.actor.displayName} dans ${activity.title} : `;
    if (event.kind === 'message') {
      text += event.content;
    } else {
      const child = await this.children.findById(event.childId);
      text += `${event.change === 'enrolled' ? 'a inscrit' : 'a désinscrit'} ${child?.firstName ?? 'un jeune'}`;
      if (activity.remainingPlaces === 0) text += ' (complet)';
    }
    const notifications = recipients.map((userId) =>
      createNotification({
        id: this.newId(),
        userId,
        kind: event.kind,
        text,
        link: `/activities/${activity.id}`,
        createdAt: this.now(),
      }),
    );

    await this.notifications.saveMany(notifications);
    await Promise.all(
      notifications.map((notification) => this.bus.publish({ type: 'notification.created', notification })),
    );
  }
}
