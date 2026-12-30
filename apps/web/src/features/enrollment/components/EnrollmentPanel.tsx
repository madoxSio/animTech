'use client';

import type { ChildOption } from '@animtech/shared';
import { type FormEvent, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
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

  const taken = roster.capacity - roster.remainingPlaces;

  return (
    <Card size="sm" aria-label="Inscriptions">
      <CardHeader>
        <CardTitle className="text-sm">Inscriptions</CardTitle>
        <CardAction>
          {closed ? (
            <Badge variant="secondary">Close</Badge>
          ) : (
            <Badge variant={roster.remainingPlaces > 0 ? 'default' : 'destructive'}>
              {roster.remainingPlaces > 0 ? 'Ouverte' : 'Complet'}
            </Badge>
          )}
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1.5">
          <Progress value={(taken / roster.capacity) * 100} aria-label="Remplissage" />
          <p aria-label="Places restantes" className="text-xs text-muted-foreground">
            {roster.remainingPlaces} place(s) sur {roster.capacity} · {roster.staffCount} animateur(s)
          </p>
        </div>

        <ul className="flex flex-wrap gap-1.5" aria-label="Jeunes inscrits">
          {roster.enrolled.map((e) => (
            <li
              key={e.childId}
              className="flex items-center gap-1 rounded-full bg-muted py-0.5 pr-1 pl-2.5 text-xs"
            >
              <span>
                {name(e.childId)} <span className="text-muted-foreground">({e.age} ans)</span>
              </span>
              {!closed && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="rounded-full"
                  disabled={pending}
                  aria-label={`Désinscrire ${name(e.childId)}`}
                  onClick={() => void run(() => unenroll(e.childId), `${name(e.childId)} est désinscrit(e).`)}
                >
                  <X />
                </Button>
              )}
            </li>
          ))}
        </ul>

        {!closed && (
          <form className="flex gap-2" onSubmit={onSubmit}>
            <select
              aria-label="Jeune à inscrire"
              value={childId}
              onChange={(e) => setChildId(e.target.value)}
              className="h-8 min-w-0 flex-1 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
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

        {feedback && (
          <Alert
            variant={feedback.tone === 'error' ? 'destructive' : 'default'}
            role={feedback.tone === 'error' ? 'alert' : 'status'}
          >
            <AlertDescription>{feedback.text}</AlertDescription>
          </Alert>
        )}
        {lastChange && lastChange.by.id !== user.id && (
          <p className="text-xs text-muted-foreground" aria-label="Dernière action">
            {lastChange.by.displayName} a {lastChange.type === 'enrolled' ? 'inscrit' : 'désinscrit'}{' '}
            {name(lastChange.childId)}.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
