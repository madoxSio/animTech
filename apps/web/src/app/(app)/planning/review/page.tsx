import type { AuthoredPlanView } from '@animtech/shared';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { PlanningRefresh } from '@/features/planning/components/PlanningRefresh';
import { PlanningTabs } from '@/features/planning/components/PlanningTabs';
import { PlanCard } from '@/features/planning/components/PlanCard';
import { serverFetch } from '@/lib/api/server';
import { currentUser } from '@/lib/api/session';

export default async function ReviewPlansPage() {
  const user = await currentUser();
  if (user.role !== 'direction') redirect('/planning');
  const plans = await serverFetch<AuthoredPlanView[]>('/plans/to-review');

  return (
    <>
      <PlanningRefresh />
      <PageHeader title="Planning" description="Les plannings envoyés par les animateurs.">
        <PlanningTabs user={user} active="review" toReview={plans.length} />
      </PageHeader>
      <ul aria-label="Plannings à valider" className="space-y-4">
        {plans.length === 0 && (
          <li className="text-sm text-muted-foreground">Aucun planning en attente. Tout est à jour.</li>
        )}
        {plans.map((plan) => (
          <PlanCard key={plan.id} plan={plan} />
        ))}
      </ul>
    </>
  );
}
