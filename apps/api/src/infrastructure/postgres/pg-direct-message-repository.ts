import type pg from 'pg';
import type { DirectMessageRepository } from '../../application/ports/direct-message-repository.js';
import type { DirectMessage } from '../../domain/direct/direct-message.js';

interface DirectMessageRow {
  id: string;
  from_id: string;
  to_id: string;
  content: string;
  sent_at: Date;
}

const toDirectMessage = (r: DirectMessageRow): DirectMessage => ({
  id: r.id,
  fromId: r.from_id,
  toId: r.to_id,
  content: r.content,
  sentAt: r.sent_at,
});

export class PgDirectMessageRepository implements DirectMessageRepository {
  constructor(private readonly pool: pg.Pool) {}

  async save(m: DirectMessage): Promise<void> {
    await this.pool.query(
      'INSERT INTO direct_messages (id, from_id, to_id, content, sent_at) VALUES ($1, $2, $3, $4, $5)',
      [m.id, m.fromId, m.toId, m.content, m.sentAt],
    );
  }

  async conversation(userId: string, otherId: string, limit: number): Promise<DirectMessage[]> {
    const { rows } = await this.pool.query<DirectMessageRow>(
      `SELECT id, from_id, to_id, content, sent_at FROM direct_messages
       WHERE LEAST(from_id, to_id) = LEAST($1::uuid, $2::uuid)
         AND GREATEST(from_id, to_id) = GREATEST($1::uuid, $2::uuid)
       ORDER BY sent_at DESC LIMIT $3`,
      [userId, otherId, limit],
    );
    return rows.map(toDirectMessage).reverse();
  }

  async markRead(readerId: string, otherId: string, at: Date): Promise<void> {
    await this.pool.query(
      'UPDATE direct_messages SET read_at = $3 WHERE to_id = $1 AND from_id = $2 AND read_at IS NULL',
      [readerId, otherId, at],
    );
  }

  async unreadCounts(userId: string): Promise<Map<string, number>> {
    const { rows } = await this.pool.query<{ from_id: string; count: string }>(
      'SELECT from_id, count(*) FROM direct_messages WHERE to_id = $1 AND read_at IS NULL GROUP BY from_id',
      [userId],
    );
    return new Map(rows.map((r) => [r.from_id, Number(r.count)]));
  }
}
