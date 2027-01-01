'use client';

import type { ChildDocumentItem } from '@animtech/shared';
import {
  DOCUMENT_KINDS,
  DOCUMENT_TYPES,
  type DocumentKind,
  MAX_DOCUMENT_BYTES,
} from '@animtech/shared/limits';
import { FileText, Trash2, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type ChangeEvent, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HttpError, http } from '@/lib/api/client';
import { DOCUMENT_LABELS, ERRORS } from '../labels';

export function ChildDocuments({ childId, documents }: { childId: string; documents: ChildDocumentItem[] }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setPending(true);
    setError(null);
    try {
      await action();
      router.refresh();
    } catch (err) {
      const code =
        err instanceof HttpError ? (err.status === 413 ? 'DOCUMENT_TOO_LARGE' : err.body?.error) : '';
      setError(ERRORS[code ?? ''] ?? 'Envoi impossible, réessaie.');
    } finally {
      setPending(false);
    }
  }

  function onFile(e: ChangeEvent<HTMLInputElement>, kind: DocumentKind) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_DOCUMENT_BYTES) return setError(ERRORS.DOCUMENT_TOO_LARGE!);
    void run(() =>
      http(`/children/${childId}/documents?kind=${kind}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/octet-stream',
          'x-file-name': encodeURIComponent(file.name),
        },
        body: file,
      }),
    );
  }

  return (
    <Card role="region" aria-label="Pièces jointes">
      <CardHeader>
        <CardTitle>Pièces jointes</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs text-muted-foreground">
          Visibles par la direction seulement. PDF ou photo, 3 Mo maximum. Pendant les tests, n’envoie que des
          documents fictifs.
        </p>
        {DOCUMENT_KINDS.map((kind) => (
          <div key={kind} className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <p className="font-medium">{DOCUMENT_LABELS[kind]}</p>
              <Button asChild size="sm" variant="outline">
                <label className={pending ? 'pointer-events-none opacity-50' : 'cursor-pointer'}>
                  <Upload /> Ajouter
                  <input
                    type="file"
                    className="sr-only"
                    aria-label={`Ajouter : ${DOCUMENT_LABELS[kind]}`}
                    accept={DOCUMENT_TYPES.join(',')}
                    disabled={pending}
                    onChange={(e) => onFile(e, kind)}
                  />
                </label>
              </Button>
            </div>
            <ul>
              {documents
                .filter((d) => d.kind === kind)
                .map((d) => (
                  <li key={d.id} className="flex items-center gap-2">
                    <FileText className="size-4 shrink-0 text-muted-foreground" />
                    <a
                      href={`/api/children/${childId}/documents/${d.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="min-w-0 flex-1 truncate text-primary hover:underline"
                    >
                      {d.fileName}
                    </a>
                    {confirming === d.id ? (
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={pending}
                        onClick={() =>
                          void run(() => http(`/children/${childId}/documents/${d.id}`, { method: 'DELETE' }))
                        }
                      >
                        Confirmer la suppression
                      </Button>
                    ) : (
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={`Supprimer ${d.fileName}`}
                        onClick={() => setConfirming(d.id)}
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </li>
                ))}
            </ul>
          </div>
        ))}
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
