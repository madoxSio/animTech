'use client';

import type { ChildOption } from '@animtech/shared';
import { type FormEvent, useMemo, useState } from 'react';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useUser } from '@/features/auth/context/user-context';
import { SocketError, errorMessage } from '@/lib/realtime/errors';
import type { useEnrollment } from '../hooks/use-enrollment';

interface Props {
  enrollment: ReturnType<typeof useEnrollment>;
  childOptions: ChildOption[];
}

export function EnrollmentPanel({ enrollment, childOptions }: Props) {
  const user = useUser();
  const { roster, lastChange, enroll, unenroll } = enrollment;
  const [childId, setChildId] = useState('');
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  const byId = useMemo(() => new Map(childOptions.map((c) => [c.id, c])), [childOptions]);
  const enrolledIds = new Set(roster?.enrolled.map((e) => e.childId));
  const candidates = childOptions.filter((c) => !enrolledIds.has(c.id));
  const name = (id: string) => byId.get(id)?.firstName ?? 'Jeune';

  async function run(action: () => Promise<void>, success: string) {
    setPending(true);
    try {
      await action();
      setFeedback({ tone: 'info', text: success });
    } catch (err) {
      setFeedback({ tone: 'error', text: errorMessage(err instanceof SocketError ? err.code : 'TIMEOUT') });
    } finally {
      setPending(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!childId) return;
    const chosen = childId;
    await run(() => enroll(chosen), `${name(chosen)} est inscrit(e).`);
    setChildId('');
  }

  if (!roster) return null;
  const closed = roster.status === 'closed';

  return (
    <Card className="stack" aria-label="Inscriptions">
      <div className="row">
        <strong>Inscriptions</strong>
        {closed ? (
          <Badge tone="muted">Close</Badge>
        ) : (
          <Badge tone={roster.remainingPlaces > 0 ? 'ok' : 'danger'}>
            {roster.remainingPlaces > 0 ? 'Ouverte' : 'Complet'}
          </Badge>
        )}
      </div>
      <p aria-label="Places restantes">
        {roster.remainingPlaces} place(s) sur {roster.capacity} · {roster.staffCount} animateur(s)
      </p>

      <ul className="roster" aria-label="Jeunes inscrits">
        {roster.enrolled.map((e) => (
          <li key={e.childId} className="row">
            <span>
              {name(e.childId)} <span className="muted">({e.age} ans)</span>
            </span>
            {!closed && (
              <Button
                variant="link"
                disabled={pending}
                aria-label={`Désinscrire ${name(e.childId)}`}
                onClick={() => void run(() => unenroll(e.childId), `${name(e.childId)} est désinscrit(e).`)}
              >
                Retirer
              </Button>
            )}
          </li>
        ))}
      </ul>

      {!closed && (
        <form className="row" onSubmit={onSubmit}>
          <select
            aria-label="Jeune à inscrire"
            value={childId}
            onChange={(e) => setChildId(e.target.value)}
            style={{ flex: 1 }}
          >
            <option value="">Choisir un jeune…</option>
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.firstName} ({c.age} ans)
              </option>
            ))}
          </select>
          <Button type="submit" disabled={pending || !childId}>
            Inscrire
          </Button>
        </form>
      )}

      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}
      {lastChange && lastChange.by.id !== user.id && (
        <p className="muted" aria-label="Dernière action">
          {lastChange.by.displayName} a {lastChange.type === 'enrolled' ? 'inscrit' : 'désinscrit'}{' '}
          {name(lastChange.childId)}.
        </p>
      )}
    </Card>
  );
}
