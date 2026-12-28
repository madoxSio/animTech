import type pg from 'pg';
import type { RoomBanRepository } from '../../application/ports/room-ban-repository.js';
import type { RoomBan } from '../../domain/moderation/room-ban.js';

export class PgRoomBanRepository implements RoomBanRepository {
  constructor(private readonly pool: pg.Pool) {}

  async save(ban: RoomBan): Promise<void> {
    await this.pool.query(
      `INSERT INTO room_bans (activity_id, user_id, banned_by, reason, banned_at) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (activity_id, user_id) DO UPDATE SET banned_by = $3, reason = $4, banned_at = $5`,
      [ban.activityId, ban.userId, ban.bannedBy, ban.reason, ban.bannedAt],
    );
  }

  async remove(activityId: string, userId: string): Promise<void> {
    await this.pool.query('DELETE FROM room_bans WHERE activity_id = $1 AND user_id = $2', [
      activityId,
      userId,
    ]);
  }

  async isBanned(activityId: string, userId: string): Promise<boolean> {
    const { rowCount } = await this.pool.query(
      'SELECT 1 FROM room_bans WHERE activity_id = $1 AND user_id = $2',
      [activityId, userId],
    );
    return (rowCount ?? 0) > 0;
  }

  async bannedUserIds(activityId: string): Promise<string[]> {
    const { rows } = await this.pool.query<{ user_id: string }>(
      'SELECT user_id FROM room_bans WHERE activity_id = $1 ORDER BY banned_at',
      [activityId],
    );
    return rows.map((r) => r.user_id);
  }
}
