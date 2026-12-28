import type pg from 'pg';
import type { NewsRepository } from '../../application/ports/news-repository.js';
import type { News } from '../../domain/news/news.js';

interface NewsRow {
  id: string;
  title: string;
  body: string;
  author_id: string;
  published_at: Date;
}

const toNews = (r: NewsRow): News => ({
  id: r.id,
  title: r.title,
  body: r.body,
  authorId: r.author_id,
  publishedAt: r.published_at,
});

export class PgNewsRepository implements NewsRepository {
  constructor(private readonly pool: pg.Pool) {}

  async save(n: News): Promise<void> {
    await this.pool.query(
      'INSERT INTO news (id, title, body, author_id, published_at) VALUES ($1, $2, $3, $4, $5)',
      [n.id, n.title, n.body, n.authorId, n.publishedAt],
    );
  }

  async listRecent(limit: number): Promise<News[]> {
    const { rows } = await this.pool.query<NewsRow>(
      'SELECT * FROM news ORDER BY published_at DESC LIMIT $1',
      [limit],
    );
    return rows.map(toNews);
  }
}
