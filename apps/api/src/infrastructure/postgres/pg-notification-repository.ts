import type pg from 'pg';
import type { NotificationRepository } from '../../application/ports/notification-repository.js';
import type { Notification, NotificationKind } from '../../domain/notification/notification.js';

interface NotificationRow {
  id: string;
  user_id: string;
  kind: NotificationKind;
  text: string;
  link: string;
  created_at: Date;
  read_at: Date | null;
}

const toNotification = (r: NotificationRow): Notification => ({
  id: r.id,
  userId: r.user_id,
  kind: r.kind,
  text: r.text,
  link: r.link,
  createdAt: r.created_at,
  readAt: r.read_at,
});

export class PgNotificationRepository implements NotificationRepository {
  constructor(private readonly pool: pg.Pool) {}

  async saveMany(notifications: readonly Notification[]): Promise<void> {
    if (notifications.length === 0) return;
    await this.pool.query(
      `INSERT INTO notifications (id, user_id, kind, text, link, created_at, read_at)
       SELECT * FROM unnest($1::uuid[], $2::uuid[], $3::text[], $4::text[], $5::text[], $6::timestamptz[], $7::timestamptz[])`,
      [
        notifications.map((n) => n.id),
        notifications.map((n) => n.userId),
        notifications.map((n) => n.kind),
        notifications.map((n) => n.text),
        notifications.map((n) => n.link),
        notifications.map((n) => n.createdAt),
        notifications.map((n) => n.readAt),
      ],
    );
  }

  async listForUser(userId: string, limit: number): Promise<Notification[]> {
    const { rows } = await this.pool.query<NotificationRow>(
      'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2',
      [userId, limit],
    );
    return rows.map(toNotification);
  }

  async unreadCount(userId: string): Promise<number> {
    const { rows } = await this.pool.query<{ count: string }>(
      'SELECT count(*) FROM notifications WHERE user_id = $1 AND read_at IS NULL',
      [userId],
    );
    return Number(rows[0]?.count ?? 0);
  }

  async markAllRead(userId: string, at: Date): Promise<void> {
    await this.pool.query('UPDATE notifications SET read_at = $2 WHERE user_id = $1 AND read_at IS NULL', [
      userId,
      at,
    ]);
  }
}
