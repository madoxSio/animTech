import type { AuthoredPlanView, SharedPlanningView } from '@animtech/shared';
import { PageHeader } from '@/components/layout/PageHeader';
import { PlanningRefresh } from '@/features/planning/components/PlanningRefresh';
import { PlanningTabs } from '@/features/planning/components/PlanningTabs';
import { WeekExplorer } from '@/features/planning/components/WeekExplorer';
import { WeekNav } from '@/features/planning/components/WeekNav';
import { fromActivity, fromPlan } from '@/features/planning/lib/entries';
import { serverFetch } from '@/lib/api/server';
import { currentUser } from '@/lib/api/session';
import { weekFromParam } from '@/lib/format/week';

export default async function PlanningPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string | string[] }>;
}) {
  const week = weekFromParam((await searchParams).week);
  const user = await currentUser();
  const isDirection = user.role === 'direction';
  const [planning, toReview] = await Promise.all([
    serverFetch<SharedPlanningView>(`/planning/${week}`),
    isDirection ? serverFetch<AuthoredPlanView[]>('/plans/to-review') : [],
  ]);
  const entries = [...planning.plans.flatMap(fromPlan), ...planning.activities.map(fromActivity)];

  return (
    <>
      <PlanningRefresh />
      <PageHeader title="Planning" description="Les plannings validés par la direction et les activités.">
        <PlanningTabs user={user} active="shared" week={week} toReview={toReview.length} />
      </PageHeader>
      <WeekNav path="/planning" week={week} />
      <section aria-label="Planning de la semaine">
        <WeekExplorer week={week} entries={entries} withPlanned={isDirection} />
      </section>
    </>
  );
}
