import type { NewsItem } from '@animtech/shared';
import { PageHeader } from '@/components/layout/PageHeader';
import { PublishNewsForm } from '@/features/news/components/PublishNewsForm';
import { NewsFeed } from '@/features/news/components/NewsFeed';
import { serverFetch } from '@/lib/api/server';
import { currentUser } from '@/lib/api/session';

export default async function NewsPage() {
  const [user, news] = await Promise.all([currentUser(), serverFetch<NewsItem[]>('/news')]);

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <PageHeader title="Actualités" description="Les annonces de la direction, en direct." />
      {user.role === 'direction' && <PublishNewsForm />}
      <NewsFeed initial={news} />
    </section>
  );
}
