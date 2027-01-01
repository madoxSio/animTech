'use client';

import type { ChildOption } from '@animtech/shared';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useUser } from '@/features/auth/context/user-context';
import { SocketError, errorMessage } from '@/lib/realtime/errors';
import { fullName } from '@/lib/search';
import { useCandidates } from '../hooks/use-candidates';
import type { useEnrollment } from '../hooks/use-enrollment';
import { CandidatePicker } from './CandidatePicker';

interface Props {
  activityId: string;
  enrollment: ReturnType<typeof useEnrollment>;
  childOptions: ChildOption[];
}

export function EnrollmentPanel({ activityId, enrollment, childOptions }: Props) {
  const user = useUser();
  const { roster, lastChange, enroll, unenroll } = enrollment;
  const children = useCandidates(activityId, roster?.version) ?? childOptions;
  const [feedback, setFeedback] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  const byId = useMemo(() => new Map(children.map((c) => [c.id, c])), [children]);
  const enrolledIds = new Set(roster?.enrolled.map((e) => e.childId));
  const candidates = children.filter((c) => !enrolledIds.has(c.id));
  const name = (id: string) => byId.get(id)?.firstName ?? 'Jeune';

  const label = (id: string) => {
    const child = byId.get(id);
    return child ? fullName(child) : 'Jeune';
  };

  async function run(action: () => Promise<void>, success: string): Promise<boolean> {
    setPending(true);
    try {
      await action();
      setFeedback({ tone: 'info', text: success });
      return true;
    } catch (err) {
      setFeedback({ tone: 'error', text: errorMessage(err instanceof SocketError ? err.code : 'TIMEOUT') });
      return false;
    } finally {
      setPending(false);
    }
  }

  if (!roster) return null;
  const closed = roster.status === 'closed';

  const taken = roster.capacity - roster.remainingPlaces;

  return (
    <Card id="inscriptions" size="sm" aria-label="Inscriptions" className="scroll-mt-16">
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
              <Link href={`/children/${e.childId}`} className="hover:underline">
                {label(e.childId)} <span className="text-muted-foreground">({e.age} ans)</span>
              </Link>
              {!closed && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className="rounded-full"
                  disabled={pending}
                  aria-label={`Désinscrire ${label(e.childId)}`}
                  onClick={() => void run(() => unenroll(e.childId), `${name(e.childId)} est désinscrit(e).`)}
                >
                  <X />
                </Button>
              )}
            </li>
          ))}
        </ul>

        {!closed && (
          <CandidatePicker
            candidates={candidates}
            pending={pending}
            onEnroll={(child) => run(() => enroll(child.id), `${child.firstName} est inscrit(e).`)}
          />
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
