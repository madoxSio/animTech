import type { ActivitySummary } from '@animtech/shared';
import { PageHeader } from '@/components/layout/PageHeader';
import { ActivityBrowser } from '@/features/activities/components/ActivityBrowser';
import { serverFetch } from '@/lib/api/server';
import { today } from '@/lib/format/week';

export default async function ActivitiesPage() {
  const activities = await serverFetch<ActivitySummary[]>('/activities');

  return (
    <>
      <PageHeader
        title="Activités"
        description="Chaque activité a son salon : discussion, présents et inscriptions en direct."
      />
      <ActivityBrowser activities={activities} today={today()} />
    </>
  );
}
