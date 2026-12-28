import type { Activity } from '../../domain/activity/activity.js';
import type { Message } from '../../domain/chat/message.js';
import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityRepository } from '../ports/activity-repository.js';
import type { FollowerRepository } from '../ports/follower-repository.js';
import type { MessageRepository } from '../ports/message-repository.js';
import type { PresenceStore } from '../ports/presence-store.js';
import type { RoomBanRepository } from '../ports/room-ban-repository.js';
import type { UserRepository } from '../ports/user-repository.js';

export const HISTORY_SIZE = 50;
export const CATCH_UP_LIMIT = 500;

export interface RoomState {
  activity: Activity;
  history: Message[];
  members: User[];
  authors: User[];
  banned: User[];
}

export class JoinRoom {
  constructor(
    private readonly activities: ActivityRepository,
    private readonly messages: MessageRepository,
    private readonly presence: PresenceStore,
    private readonly users: UserRepository,
    private readonly followers: FollowerRepository,
    private readonly bans: RoomBanRepository,
  ) {}

  async execute(
    user: User,
    roomId: string,
    since?: Date,
  ): Promise<Result<RoomState, 'ROOM_NOT_FOUND' | 'ROOM_BANNED'>> {
    const activity = await this.activities.findById(roomId);
    if (!activity) return fail('ROOM_NOT_FOUND');
    if (await this.bans.isBanned(roomId, user.id)) return fail('ROOM_BANNED');

    await Promise.all([this.presence.join(roomId, user.id), this.followers.follow(roomId, user.id)]);
    const [history, memberIds] = await Promise.all([
      since
        ? this.messages.listSince(roomId, since, CATCH_UP_LIMIT)
        : this.messages.listRecent(roomId, HISTORY_SIZE),
      this.presence.members(roomId),
    ]);
    const authorIds = [...new Set(history.map((m) => m.authorId))];
    const [members, authors] = await Promise.all([
      this.users.findByIds(memberIds),
      this.users.findByIds(authorIds),
    ]);
    const banned =
      user.role === 'direction' ? await this.users.findByIds(await this.bans.bannedUserIds(roomId)) : [];
    return ok({ activity, history, members, authors, banned });
  }
}
