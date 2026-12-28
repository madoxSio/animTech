import type { Activity } from '../../domain/activity/activity.js';
import type { Message } from '../../domain/chat/message.js';
import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityRepository } from '../ports/activity-repository.js';
import type { FollowerRepository } from '../ports/follower-repository.js';
import type { MessageRepository } from '../ports/message-repository.js';
import type { PresenceStore } from '../ports/presence-store.js';
import type { UserRepository } from '../ports/user-repository.js';

export const HISTORY_SIZE = 50;

export interface RoomState {
  activity: Activity;
  history: Message[];
  members: User[];
  authors: User[];
}

export class JoinRoom {
  constructor(
    private readonly activities: ActivityRepository,
    private readonly messages: MessageRepository,
    private readonly presence: PresenceStore,
    private readonly users: UserRepository,
    private readonly followers: FollowerRepository,
  ) {}

  async execute(user: User, roomId: string): Promise<Result<RoomState, 'ROOM_NOT_FOUND'>> {
    const activity = await this.activities.findById(roomId);
    if (!activity) return fail('ROOM_NOT_FOUND');

    await Promise.all([this.presence.join(roomId, user.id), this.followers.follow(roomId, user.id)]);
    const [history, memberIds] = await Promise.all([
      this.messages.listRecent(roomId, HISTORY_SIZE),
      this.presence.members(roomId),
    ]);
    const authorIds = [...new Set(history.map((m) => m.authorId))];
    const [members, authors] = await Promise.all([
      this.users.findByIds(memberIds),
      this.users.findByIds(authorIds),
    ]);
    return ok({ activity, history, members, authors });
  }
}
