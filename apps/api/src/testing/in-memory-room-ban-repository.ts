import type { RoomBanRepository } from '../application/ports/room-ban-repository.js';
import type { RoomBan } from '../domain/moderation/room-ban.js';

export class InMemoryRoomBanRepository implements RoomBanRepository {
  bans: RoomBan[] = [];

  async save(ban: RoomBan) {
    await this.remove(ban.activityId, ban.userId);
    this.bans.push(ban);
  }

  async remove(activityId: string, userId: string) {
    this.bans = this.bans.filter((b) => !(b.activityId === activityId && b.userId === userId));
  }

  async isBanned(activityId: string, userId: string) {
    return this.bans.some((b) => b.activityId === activityId && b.userId === userId);
  }

  async bannedUserIds(activityId: string) {
    return this.bans.filter((b) => b.activityId === activityId).map((b) => b.userId);
  }
}
