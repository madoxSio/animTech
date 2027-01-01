import type { ChildOption, InfirmarySnapshot } from '@animtech/shared';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { InfirmaryView } from '@/features/infirmary/components/InfirmaryView';
import { serverFetch } from '@/lib/api/server';

export default async function InfirmaryPage() {
  const [infirmary, children] = await Promise.all([
    serverFetch<InfirmarySnapshot>('/infirmary'),
    serverFetch<ChildOption[]>('/children'),
  ]);

  return (
    <section>
      <PageHeader title="Infirmerie" description="Chaque soin, même bénin, est noté tout de suite.">
        <Button asChild variant="outline">
          <Link href="/infirmary/guides">Fiches réflexes</Link>
        </Button>
      </PageHeader>
      <InfirmaryView initial={infirmary} childOptions={children} />
    </section>
  );
}
