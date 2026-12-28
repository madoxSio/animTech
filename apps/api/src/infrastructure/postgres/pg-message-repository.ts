import type pg from 'pg';
import type { MessageRepository } from '../../application/ports/message-repository.js';
import type { Message } from '../../domain/chat/message.js';

interface MessageRow {
  id: string;
  room_id: string;
  author_id: string;
  content: string;
  sent_at: Date;
}

const toMessage = (r: MessageRow): Message => ({
  id: r.id,
  roomId: r.room_id,
  authorId: r.author_id,
  content: r.content,
  sentAt: r.sent_at,
});

export class PgMessageRepository implements MessageRepository {
  constructor(private readonly pool: pg.Pool) {}

  async save(m: Message): Promise<void> {
    await this.pool.query(
      'INSERT INTO messages (id, room_id, author_id, content, sent_at) VALUES ($1, $2, $3, $4, $5)',
      [m.id, m.roomId, m.authorId, m.content, m.sentAt],
    );
  }

  async listRecent(roomId: string, limit: number): Promise<Message[]> {
    const { rows } = await this.pool.query<MessageRow>(
      'SELECT * FROM messages WHERE room_id = $1 ORDER BY sent_at DESC LIMIT $2',
      [roomId, limit],
    );
    return rows.map(toMessage).reverse();
  }
}
