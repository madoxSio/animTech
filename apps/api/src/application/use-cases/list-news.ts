import type { News } from '../../domain/news/news.js';
import type { NewsRepository } from '../ports/news-repository.js';

export const NEWS_PAGE_SIZE = 20;

export class ListNews {
  constructor(private readonly news: NewsRepository) {}

  execute(): Promise<News[]> {
    return this.news.listRecent(NEWS_PAGE_SIZE);
  }
}
