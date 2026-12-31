import type pg from 'pg';
import type { ImageStorage, StoredImage } from '../../application/ports/image-storage.js';
import type { ImageMime } from '../../domain/chat/image.js';

export class PgImageStorage implements ImageStorage {
  constructor(private readonly pool: pg.Pool) {}

  async put(key: string, image: StoredImage): Promise<void> {
    await this.pool.query(
      `INSERT INTO stored_images (key, mime, data) VALUES ($1, $2, $3)
       ON CONFLICT (key) DO UPDATE SET mime = EXCLUDED.mime, data = EXCLUDED.data`,
      [key, image.mime, Buffer.from(image.bytes)],
    );
  }

  async get(key: string): Promise<StoredImage | null> {
    const { rows } = await this.pool.query<{ mime: ImageMime; data: Buffer }>(
      'SELECT mime, data FROM stored_images WHERE key = $1',
      [key],
    );
    return rows[0] ? { mime: rows[0].mime, bytes: rows[0].data } : null;
  }
}
