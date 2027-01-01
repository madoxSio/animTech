import type { MyPlanResponse } from '@animtech/shared';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { PlanEditor } from '@/features/planning/components/PlanEditor';
import { PlanningRefresh } from '@/features/planning/components/PlanningRefresh';
import { PlanningTabs } from '@/features/planning/components/PlanningTabs';
import { WeekNav } from '@/features/planning/components/WeekNav';
import { serverFetch } from '@/lib/api/server';
import { currentUser } from '@/lib/api/session';
import { weekFromParam } from '@/lib/format/week';

export default async function MyPlanPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string | string[] }>;
}) {
  const week = weekFromParam((await searchParams).week);
  const user = await currentUser();
  if (user.role !== 'animateur') redirect(`/planning?week=${week}`);
  const { plan } = await serverFetch<MyPlanResponse>(`/plans/mine/${week}`);

  return (
    <>
      <PlanningRefresh />
      <PageHeader title="Planning" description="Prépare ta semaine, puis envoie-la à la direction.">
        <PlanningTabs user={user} active="mine" week={week} />
      </PageHeader>
      <WeekNav path="/planning/mine" week={week} />
      <PlanEditor key={week} week={week} plan={plan} />
    </>
  );
}
