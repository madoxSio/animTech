import type pg from 'pg';
import type { MessageRepository, StoredImage } from '../../application/ports/message-repository.js';
import type { ImageMime } from '../../domain/chat/image.js';
import type { Message } from '../../domain/chat/message.js';

interface MessageRow {
  id: string;
  room_id: string;
  author_id: string;
  content: string;
  sent_at: Date;
  image_mime: ImageMime | null;
  image_size: number | null;
}

const COLUMNS = 'id, room_id, author_id, content, sent_at, image_mime, image_size';

const toMessage = (r: MessageRow): Message => ({
  id: r.id,
  roomId: r.room_id,
  authorId: r.author_id,
  content: r.content,
  sentAt: r.sent_at,
  image: r.image_mime ? { mime: r.image_mime, size: r.image_size ?? 0 } : null,
});

const INSERT = `INSERT INTO messages (id, room_id, author_id, content, sent_at, image_mime, image_size)
  VALUES ($1, $2, $3, $4, $5, $6, $7)`;

const params = (m: Message) => [
  m.id,
  m.roomId,
  m.authorId,
  m.content,
  m.sentAt,
  m.image?.mime ?? null,
  m.image?.size ?? null,
];

export class PgMessageRepository implements MessageRepository {
  constructor(private readonly pool: pg.Pool) {}

  async save(m: Message): Promise<void> {
    await this.pool.query(INSERT, params(m));
  }

  async saveWithImage(m: Message, bytes: Uint8Array): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(INSERT, params(m));
      await client.query('INSERT INTO message_images (message_id, data) VALUES ($1, $2)', [
        m.id,
        Buffer.from(bytes),
      ]);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async findImage(messageId: string): Promise<StoredImage | null> {
    const { rows } = await this.pool.query<{ room_id: string; image_mime: ImageMime; data: Buffer }>(
      `SELECT m.room_id, m.image_mime, i.data FROM message_images i
       JOIN messages m ON m.id = i.message_id WHERE i.message_id = $1`,
      [messageId],
    );
    const row = rows[0];
    return row ? { roomId: row.room_id, mime: row.image_mime, bytes: row.data } : null;
  }

  async listRecent(roomId: string, limit: number): Promise<Message[]> {
    const { rows } = await this.pool.query<MessageRow>(
      `SELECT ${COLUMNS} FROM messages WHERE room_id = $1 ORDER BY sent_at DESC LIMIT $2`,
      [roomId, limit],
    );
    return rows.map(toMessage).reverse();
  }

  async listSince(roomId: string, since: Date, limit: number): Promise<Message[]> {
    const { rows } = await this.pool.query<MessageRow>(
      `SELECT ${COLUMNS} FROM messages WHERE room_id = $1 AND sent_at >= $2 ORDER BY sent_at ASC LIMIT $3`,
      [roomId, since, limit],
    );
    return rows.map(toMessage);
  }

  async countByRoomSince(since: Date): Promise<Map<string, number>> {
    const { rows } = await this.pool.query<{ room_id: string; count: string }>(
      'SELECT room_id, count(*) FROM messages WHERE sent_at >= $1 GROUP BY room_id',
      [since],
    );
    return new Map(rows.map((r) => [r.room_id, Number(r.count)]));
  }
}
