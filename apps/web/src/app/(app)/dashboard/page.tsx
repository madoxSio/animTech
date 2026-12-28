import type { DashboardSnapshot } from '@animtech/shared';
import { redirect } from 'next/navigation';
import { DashboardView } from '@/features/dashboard/components/DashboardView';
import { serverFetch } from '@/lib/api/server';
import { currentUser } from '@/lib/api/session';

export default async function DashboardPage() {
  const user = await currentUser();
  if (user.role !== 'direction') redirect('/activities');
  const dashboard = await serverFetch<DashboardSnapshot>('/dashboard');

  return (
    <section className="stack">
      <h2>Tableau de bord</h2>
      <DashboardView initial={dashboard} />
    </section>
  );
}
