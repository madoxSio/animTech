import type { DashboardSnapshot } from '@animtech/shared';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { DashboardView } from '@/features/dashboard/components/DashboardView';
import { serverFetch } from '@/lib/api/server';
import { currentUser } from '@/lib/api/session';

export default async function DashboardPage() {
  const user = await currentUser();
  if (user.role !== 'direction') redirect('/activities');
  const dashboard = await serverFetch<DashboardSnapshot>('/dashboard');

  return (
    <section>
      <PageHeader title="Tableau de bord" description="Ce qui se passe dans les salons, en ce moment." />
      <DashboardView initial={dashboard} />
    </section>
  );
}
