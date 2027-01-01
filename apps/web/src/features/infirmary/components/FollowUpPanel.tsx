'use client';

import type { AddFollowUpRequest, CareRecordItem, FollowUpKind } from '@animtech/shared';
import { FOLLOW_UP_KINDS, MAX_CARE_TEXT } from '@animtech/shared/limits';
import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDateTime } from '@/lib/format/date';
import { infirmaryError } from '../errors';
import { selectClass } from './fields';

const LABELS: Record<FollowUpKind, string> = {
  samu_called: 'SAMU appelé',
  firefighters_came: 'Pompiers intervenus',
  family_informed: 'Famille prévenue',
  note: 'Note ou correction',
};

interface Props {
  record: CareRecordItem;
  onSubmit: (input: AddFollowUpRequest) => Promise<void>;
}

export function FollowUpPanel({ record, onSubmit }: Props) {
  const [kind, setKind] = useState<FollowUpKind>(record.pendingCalls[0] ?? 'note');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    try {
      await onSubmit({ kind, text });
      setKind(record.pendingCalls.find((call) => call !== kind) ?? 'note');
      setText('');
      setError(null);
    } catch (err) {
      setError(infirmaryError(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-1" aria-label="Suivi du passage">
        {record.followUps.length === 0 && (
          <li className="text-muted-foreground">Aucun suivi pour l’instant.</li>
        )}
        {record.followUps.map((f) => (
          <li key={f.id}>
            <strong className="font-medium">{LABELS[f.kind]}</strong>
            {f.text && ` : ${f.text}`}{' '}
            <span className="text-xs text-muted-foreground">
              {formatDateTime(f.createdAt)} · {f.author.displayName}
            </span>
          </li>
        ))}
      </ul>
      <form className="flex flex-wrap gap-2" onSubmit={submit} aria-label="Ajouter un suivi">
        <select
          aria-label="Type de suivi"
          value={kind}
          onChange={(e) => setKind(e.target.value as FollowUpKind)}
          className={`${selectClass} sm:w-52`}
        >
          {FOLLOW_UP_KINDS.map((k) => (
            <option key={k} value={k}>
              {LABELS[k]}
            </option>
          ))}
        </select>
        <Input
          aria-label="Précision"
          placeholder={kind === 'note' ? 'Texte de la note' : 'Précision (facultatif)'}
          className="min-w-0 flex-1"
          maxLength={MAX_CARE_TEXT}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" disabled={pending}>
          Ajouter
        </Button>
      </form>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Un passage enregistré ne se modifie pas : une erreur se corrige par une note, datée et signée.
      </p>
    </div>
  );
}
