import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { RoomBanRepository } from '../ports/room-ban-repository.js';
import type { UserRepository } from '../ports/user-repository.js';

export class UnbanFromRoom {
  constructor(
    private readonly bans: RoomBanRepository,
    private readonly users: UserRepository,
  ) {}

  async execute(moderator: User, activityId: string, userId: string): Promise<Result<User[], 'FORBIDDEN'>> {
    if (moderator.role !== 'direction') return fail('FORBIDDEN');
    await this.bans.remove(activityId, userId);
    return ok(await this.users.findByIds(await this.bans.bannedUserIds(activityId)));
  }
}
