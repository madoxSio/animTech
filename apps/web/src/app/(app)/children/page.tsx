import type { ChildListItem } from '@animtech/shared';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { ChildDirectory } from '@/features/children/components/ChildDirectory';
import { serverFetch } from '@/lib/api/server';
import { currentUser } from '@/lib/api/session';

export default async function ChildrenPage() {
  const [user, childList] = await Promise.all([
    currentUser(),
    serverFetch<ChildListItem[]>('/children/files'),
  ]);

  return (
    <section className="mx-auto max-w-3xl">
      <PageHeader title="Jeunes" description="Cherche un jeune pour voir sa fiche et son planning.">
        {user.role === 'direction' && (
          <Button asChild>
            <Link href="/children/new">
              <Plus /> Ajouter un jeune
            </Link>
          </Button>
        )}
      </PageHeader>
      <ChildDirectory childList={childList} />
    </section>
  );
}
