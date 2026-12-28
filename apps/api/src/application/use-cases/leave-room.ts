import type { User } from '../../domain/user/user.js';
import type { PresenceStore } from '../ports/presence-store.js';
import type { UserRepository } from '../ports/user-repository.js';

export class LeaveRoom {
  constructor(
    private readonly presence: PresenceStore,
    private readonly users: UserRepository,
  ) {}

  async execute(user: User, roomId: string): Promise<User[]> {
    await this.presence.leave(roomId, user.id);
    return this.users.findByIds(await this.presence.members(roomId));
  }
}
