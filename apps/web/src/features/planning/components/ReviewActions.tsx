'use client';

import type { AuthoredPlanView, ReviewPlanRequest } from '@animtech/shared';
import { Check, MessageSquareWarning } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { http } from '@/lib/api/client';
import { usePlanAction } from '../hooks/use-plan-action';

export function ReviewActions({ plan }: { plan: AuthoredPlanView }) {
  const [asking, setAsking] = useState(false);
  const [comment, setComment] = useState('');
  const { run, error, pending } = usePlanAction();

  const send = (body: ReviewPlanRequest) =>
    run(() => http(`/plans/${plan.id}/review`, { method: 'POST', body: JSON.stringify(body) }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (await send({ type: 'request-changes', version: plan.version, comment })) {
      setAsking(false);
      setComment('');
    }
  }

  return (
    <div className="space-y-3">
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {asking ? (
        <form className="space-y-2" onSubmit={onSubmit} aria-label="Demander une modification">
          <Label htmlFor={`comment-${plan.id}`}>Que faut-il modifier ?</Label>
          <Textarea
            id={`comment-${plan.id}`}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            maxLength={500}
            autoFocus
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="lg" onClick={() => setAsking(false)}>
              Annuler
            </Button>
            <Button type="submit" size="lg" disabled={pending}>
              Renvoyer à {plan.author.displayName}
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" size="lg" disabled={pending} onClick={() => setAsking(true)}>
            <MessageSquareWarning /> Demander une modification
          </Button>
          {plan.status === 'submitted' && (
            <Button
              size="lg"
              disabled={pending}
              onClick={() => void send({ type: 'approve', version: plan.version })}
            >
              <Check /> Valider
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
