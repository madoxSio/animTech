import type pg from 'pg';
import type { FollowerRepository } from '../../application/ports/follower-repository.js';

export class PgFollowerRepository implements FollowerRepository {
  constructor(private readonly pool: pg.Pool) {}

  async follow(activityId: string, userId: string): Promise<void> {
    await this.pool.query(
      'INSERT INTO room_followers (activity_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [activityId, userId],
    );
  }

  async unfollow(activityId: string, userId: string): Promise<void> {
    await this.pool.query('DELETE FROM room_followers WHERE activity_id = $1 AND user_id = $2', [
      activityId,
      userId,
    ]);
  }

  async followers(activityId: string): Promise<string[]> {
    const { rows } = await this.pool.query<{ user_id: string }>(
      'SELECT user_id FROM room_followers WHERE activity_id = $1',
      [activityId],
    );
    return rows.map((r) => r.user_id);
  }
}
