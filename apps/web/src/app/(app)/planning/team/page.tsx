import type { AuthoredPlanView, TeamPlanView } from '@animtech/shared';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { PlanningRefresh } from '@/features/planning/components/PlanningRefresh';
import { PlanningTabs } from '@/features/planning/components/PlanningTabs';
import { TeamPlans } from '@/features/planning/components/TeamPlans';
import { WeekNav } from '@/features/planning/components/WeekNav';
import { serverFetch } from '@/lib/api/server';
import { currentUser } from '@/lib/api/session';
import { weekFromParam } from '@/lib/format/week';

export default async function TeamPlansPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string | string[] }>;
}) {
  const week = weekFromParam((await searchParams).week);
  const user = await currentUser();
  if (user.role !== 'direction') redirect(`/planning?week=${week}`);
  const [team, toReview] = await Promise.all([
    serverFetch<TeamPlanView[]>(`/plans/team/${week}`),
    serverFetch<AuthoredPlanView[]>('/plans/to-review'),
  ]);

  return (
    <>
      <PlanningRefresh />
      <PageHeader title="Planning" description="Qui a envoyé quoi, avec la possibilité de modifier.">
        <PlanningTabs user={user} active="team" week={week} toReview={toReview.length} />
      </PageHeader>
      <WeekNav path="/planning/team" week={week} />
      <TeamPlans team={team} />
    </>
  );
}
