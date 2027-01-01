import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { ChildForm } from '@/features/children/components/ChildForm';
import { loadChild } from '@/features/children/load-child';
import { currentUser } from '@/lib/api/session';
import { fullName } from '@/lib/search';

export default async function EditChildPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await currentUser();
  if (user.role !== 'direction') redirect(`/children/${id}`);
  const file = await loadChild(id);

  return (
    <section className="mx-auto max-w-3xl">
      <PageHeader title={`Fiche de ${fullName(file.child)}`} />
      <ChildForm file={file} />
    </section>
  );
}
