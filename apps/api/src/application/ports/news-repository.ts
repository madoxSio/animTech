import type { News } from '../../domain/news/news.js';

export interface NewsRepository {
  save(news: News): Promise<void>;
  listRecent(limit: number): Promise<News[]>;
}
