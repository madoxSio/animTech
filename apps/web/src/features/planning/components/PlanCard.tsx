import type { AuthoredPlanView } from '@animtech/shared';
import { Badge } from '@/components/ui/badge';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime } from '@/lib/format/date';
import { formatWeek } from '@/lib/format/week';
import { STATUS } from '../lib/labels';
import { PlanItemsBoard } from './PlanItemsBoard';
import { ReviewActions } from './ReviewActions';

export function PlanCard({ plan }: { plan: AuthoredPlanView }) {
  const sent = plan.status === 'submitted' || plan.status === 'approved';

  return (
    <li aria-label={`Planning de ${plan.author.displayName}, semaine du ${formatWeek(plan.weekStart)}`}>
      <Card>
        <CardHeader>
          <CardTitle>{plan.author.displayName}</CardTitle>
          <CardDescription>
            Semaine du {formatWeek(plan.weekStart)}
            {plan.submittedAt && `, envoyé ${formatDateTime(plan.submittedAt)}`}
          </CardDescription>
          <CardAction>
            <Badge variant={STATUS[plan.status].variant}>{STATUS[plan.status].label}</Badge>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-4">
          {plan.reviewComment && (
            <p className="whitespace-pre-line text-muted-foreground">
              Modification demandée : {plan.reviewComment}
            </p>
          )}
          <PlanItemsBoard
            week={plan.weekStart}
            items={plan.items}
            version={plan.version}
            saveTo={`/plans/${plan.id}`}
            editable={sent}
            saveHint={`${plan.author.displayName} sera prévenu(e) de la modification.`}
          />
          {sent && <ReviewActions plan={plan} />}
        </CardContent>
      </Card>
    </li>
  );
}
