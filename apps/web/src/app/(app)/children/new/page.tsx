import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { ChildForm } from '@/features/children/components/ChildForm';
import { currentUser } from '@/lib/api/session';

export default async function NewChildPage() {
  const user = await currentUser();
  if (user.role !== 'direction') redirect('/children');

  return (
    <section className="mx-auto max-w-3xl">
      <PageHeader
        title="Ajouter un jeune"
        description="Seuls le nom, le prénom et la date de naissance sont obligatoires pour commencer."
      />
      <ChildForm />
    </section>
  );
}
