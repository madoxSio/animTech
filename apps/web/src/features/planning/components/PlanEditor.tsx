'use client';

import type { ActivityPlanView } from '@animtech/shared';
import { Send, Undo2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { http } from '@/lib/api/client';
import { usePlanAction } from '../hooks/use-plan-action';
import { STATUS } from '../lib/labels';
import { PlanItemsBoard } from './PlanItemsBoard';

const HINTS: Record<ActivityPlanView['status'], string> = {
  draft: 'Visible par toi seul tant que tu ne l’as pas envoyé.',
  submitted: 'Envoyé à la direction. Reprends-le si tu veux le modifier.',
  approved: 'Validé : tes créneaux sont dans le planning de la semaine.',
  changes_requested: 'Modifie ton planning, puis renvoie-le.',
};

export function PlanEditor({ week, plan }: { week: string; plan: ActivityPlanView | null }) {
  const { run, error, pending } = usePlanAction();

  const status = plan?.status ?? 'draft';
  const items = plan?.items ?? [];
  const version = plan?.version ?? 0;
  const editable = status === 'draft' || status === 'changes_requested';

  const post = (action: 'submit' | 'withdraw') =>
    run(() => http(`/plans/mine/${week}/${action}`, { method: 'POST', body: JSON.stringify({ version }) }));

  return (
    <section aria-label="Mon planning" className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Badge variant={STATUS[status].variant}>{STATUS[status].label}</Badge>
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">{HINTS[status]}</p>
        {editable && (
          <Button size="lg" disabled={pending || items.length === 0} onClick={() => void post('submit')}>
            <Send /> Envoyer à la direction
          </Button>
        )}
        {status === 'submitted' && (
          <Button size="lg" variant="outline" disabled={pending} onClick={() => void post('withdraw')}>
            <Undo2 /> Reprendre
          </Button>
        )}
      </div>

      {status === 'changes_requested' && plan?.reviewComment && (
        <Alert>
          <AlertTitle>La direction demande une modification</AlertTitle>
          <AlertDescription className="whitespace-pre-line">{plan.reviewComment}</AlertDescription>
        </Alert>
      )}
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <PlanItemsBoard
        week={week}
        items={items}
        version={version}
        saveTo={`/plans/mine/${week}`}
        editable={editable}
        saveHint="Enregistré dans ton brouillon."
      />
    </section>
  );
}
