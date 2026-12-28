import type { ActivitySummary } from '@animtech/shared';
import { PageHeader } from '@/components/layout/PageHeader';
import { ActivityCard } from '@/features/activities/components/ActivityCard';
import { serverFetch } from '@/lib/api/server';

export default async function ActivitiesPage() {
  const activities = await serverFetch<ActivitySummary[]>('/activities');

  return (
    <>
      <PageHeader
        title="Activités"
        description="Chaque activité a son salon : discussion, présents et inscriptions en direct."
      />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {activities.map((a) => (
          <ActivityCard key={a.id} activity={a} />
        ))}
      </ul>
    </>
  );
}
