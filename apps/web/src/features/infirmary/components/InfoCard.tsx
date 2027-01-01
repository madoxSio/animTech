'use client';

import type { InfirmaryInfo } from '@animtech/shared';
import { MAX_INFIRMARY_INFO_LENGTH } from '@animtech/shared/limits';
import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { infirmaryError } from '../errors';

const FIELDS: { key: keyof InfirmaryInfo; label: string }[] = [
  { key: 'structureName', label: 'Structure' },
  { key: 'manager', label: 'Responsable' },
  { key: 'deputy', label: 'Adjoint' },
  { key: 'careTeam', label: 'Suivi infirmier' },
  { key: 'kitLocation', label: 'Trousse de secours' },
];

interface Props {
  info: InfirmaryInfo;
  editable: boolean;
  onSave: (info: InfirmaryInfo) => Promise<void>;
}

export function InfoCard({ info, editable, onSave }: Props) {
  const [draft, setDraft] = useState<InfirmaryInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setPending(true);
    try {
      await onSave(draft);
      setDraft(null);
      setError(null);
    } catch (err) {
      setError(infirmaryError(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Informations générales</CardTitle>
        {editable && !draft && (
          <CardAction>
            <Button variant="ghost" size="sm" onClick={() => setDraft(info)}>
              Modifier
            </Button>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {draft ? (
          <form className="space-y-3" onSubmit={onSubmit} aria-label="Modifier les informations">
            {FIELDS.map(({ key, label }) => (
              <div key={key} className="space-y-1">
                <Label htmlFor={`info-${key}`}>{label}</Label>
                <Input
                  id={`info-${key}`}
                  value={draft[key]}
                  maxLength={MAX_INFIRMARY_INFO_LENGTH}
                  onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                />
              </div>
            ))}
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setDraft(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={pending}>
                Enregistrer
              </Button>
            </div>
          </form>
        ) : (
          <dl className="space-y-2">
            {FIELDS.map(({ key, label }) => (
              <div key={key}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd>{info[key] || 'À renseigner par la direction'}</dd>
              </div>
            ))}
          </dl>
        )}
      </CardContent>
    </Card>
  );
}
