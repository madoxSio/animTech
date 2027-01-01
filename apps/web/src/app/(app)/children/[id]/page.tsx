import { Pencil } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ChildDocuments } from '@/features/children/components/ChildDocuments';
import { ChildPlanning } from '@/features/children/components/ChildPlanning';
import { ChildRecordView } from '@/features/children/components/ChildRecordView';
import { MISSING_LABELS } from '@/features/children/labels';
import { loadChild } from '@/features/children/load-child';
import { currentUser } from '@/lib/api/session';
import { fullName } from '@/lib/search';

export default async function ChildPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [user, file] = await Promise.all([currentUser(), loadChild(id)]);
  const isDirection = user.role === 'direction';

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <Link href="/children" className="text-sm text-muted-foreground hover:text-foreground">
        ← Jeunes
      </Link>
      <PageHeader title={fullName(file.child)} description={`${file.child.age} ans`}>
        {isDirection && (
          <Button asChild variant="outline">
            <Link href={`/children/${id}/edit`}>
              <Pencil /> Modifier la fiche
            </Link>
          </Button>
        )}
      </PageHeader>
      {file.missing.length > 0 && (
        <Alert role="note" aria-label="Dossier incomplet">
          <AlertDescription>
            Il manque au dossier : {file.missing.map((m) => MISSING_LABELS[m]).join(', ')}.
          </AlertDescription>
        </Alert>
      )}
      <ChildPlanning upcoming={file.upcoming} past={file.past} />
      <ChildRecordView file={file} isDirection={isDirection} />
      {file.documents && <ChildDocuments childId={id} documents={file.documents} />}
    </section>
  );
}
