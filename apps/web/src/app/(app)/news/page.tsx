import type { NewsItem } from '@animtech/shared';
import { PublishNewsForm } from '@/features/news/components/PublishNewsForm';
import { NewsFeed } from '@/features/news/components/NewsFeed';
import { serverFetch } from '@/lib/api/server';
import { currentUser } from '@/lib/api/session';

export default async function NewsPage() {
  const [user, news] = await Promise.all([currentUser(), serverFetch<NewsItem[]>('/news')]);

  return (
    <section className="stack">
      <h2>Actualités</h2>
      {user.role === 'direction' && <PublishNewsForm />}
      <NewsFeed initial={news} />
    </section>
  );
}
