import type { Activity } from '../../domain/activity/activity.js';
import { type KickRefusal, type RoomBan, decideKick } from '../../domain/moderation/room-ban.js';
import { createNotification } from '../../domain/notification/notification.js';
import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityRepository } from '../ports/activity-repository.js';
import type { Clock } from '../ports/clock.js';
import type { EventBus } from '../ports/event-bus.js';
import type { FollowerRepository } from '../ports/follower-repository.js';
import type { IdGenerator } from '../ports/id-generator.js';
import type { NotificationRepository } from '../ports/notification-repository.js';
import type { PresenceStore } from '../ports/presence-store.js';
import type { RoomBanRepository } from '../ports/room-ban-repository.js';
import type { UserRepository } from '../ports/user-repository.js';

export type KickError = KickRefusal | 'ACTIVITY_NOT_FOUND' | 'USER_NOT_FOUND';

export interface KickOutcome {
  ban: RoomBan;
  activity: Activity;
  members: User[];
  banned: User[];
}

export class KickFromRoom {
  constructor(
    private readonly activities: ActivityRepository,
    private readonly users: UserRepository,
    private readonly bans: RoomBanRepository,
    private readonly followers: FollowerRepository,
    private readonly presence: PresenceStore,
    private readonly notifications: NotificationRepository,
    private readonly bus: EventBus,
    private readonly newId: IdGenerator,
    private readonly now: Clock,
  ) {}

  async execute(
    moderator: User,
    activityId: string,
    targetId: string,
    reason: string | undefined,
  ): Promise<Result<KickOutcome, KickError>> {
    const [activity, target] = await Promise.all([
      this.activities.findById(activityId),
      this.users.findById(targetId),
    ]);
    if (!activity) return fail('ACTIVITY_NOT_FOUND');
    if (!target) return fail('USER_NOT_FOUND');

    const decision = decideKick({ moderator, target, activityId, reason, now: this.now() });
    if (!decision.ok) return decision;
    const ban = decision.value;

    await this.bans.save(ban);
    await Promise.all([
      this.presence.removeAll(activityId, target.id),
      this.followers.unfollow(activityId, target.id),
    ]);

    const notification = createNotification({
      id: this.newId(),
      userId: target.id,
      kind: 'moderation',
      text: `${moderator.displayName} t'a exclu(e) de ${activity.title}${ban.reason ? ` : ${ban.reason}` : ''}`,
      link: '/activities',
      createdAt: ban.bannedAt,
    });
    await this.notifications.saveMany([notification]);
    await this.bus.publish({ type: 'notification.created', notification });
    await this.bus.publish({ type: 'dashboard.stale' });

    const [members, banned] = await Promise.all([
      this.presence.members(activityId).then((ids) => this.users.findByIds(ids)),
      this.bans.bannedUserIds(activityId).then((ids) => this.users.findByIds(ids)),
    ]);
    return ok({ ban, activity, members, banned });
  }
}
