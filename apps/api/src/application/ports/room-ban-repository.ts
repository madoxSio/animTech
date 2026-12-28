import type { RoomBan } from '../../domain/moderation/room-ban.js';

export interface RoomBanRepository {
  save(ban: RoomBan): Promise<void>;
  remove(activityId: string, userId: string): Promise<void>;
  isBanned(activityId: string, userId: string): Promise<boolean>;
  bannedUserIds(activityId: string): Promise<string[]>;
}
