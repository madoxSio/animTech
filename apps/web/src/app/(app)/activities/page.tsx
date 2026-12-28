import type { ActivitySummary } from '@animtech/shared';
import { ActivityCard } from '@/features/activities/components/ActivityCard';
import { serverFetch } from '@/lib/api/server';

export default async function ActivitiesPage() {
  const activities = await serverFetch<ActivitySummary[]>('/activities');

  return (
    <>
      <h2>Activités</h2>
      <ul className="stack">
        {activities.map((a) => (
          <ActivityCard key={a.id} activity={a} />
        ))}
      </ul>
    </>
  );
}
