import type { ActivitySummary } from '@animtech/shared';
import { CalendarDays, ChevronRight, Users } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { formatDateTime } from '@/lib/format/date';

export function ActivityCard({ activity: a }: { activity: ActivitySummary }) {
  const taken = a.capacity - a.remainingPlaces;
  const status =
    a.status === 'closed'
      ? { label: 'Close', variant: 'secondary' as const }
      : a.remainingPlaces === 0
        ? { label: 'Complet', variant: 'destructive' as const }
        : { label: 'Ouverte', variant: 'default' as const };

  return (
    <li>
      <Link href={`/activities/${a.id}`} className="group block">
        <Card className="h-full gap-3 p-5 transition-shadow group-hover:shadow-md group-hover:ring-primary/40">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-semibold leading-tight">{a.title}</h3>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <CalendarDays className="size-4" />
            {formatDateTime(a.startsAt)}
          </p>
          <div className="space-y-1.5">
            <Progress value={(taken / a.capacity) * 100} aria-label="Remplissage" />
            <div className="flex items-center justify-between text-sm">
              <span>
                {a.remainingPlaces} place(s) sur {a.capacity}
              </span>
              <span className="flex items-center gap-1 text-muted-foreground">
                <Users className="size-4" /> {a.staffCount} animateur(s)
              </span>
            </div>
          </div>
          <span className="flex items-center gap-1 text-sm font-medium text-primary">
            Ouvrir le salon{' '}
            <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Card>
      </Link>
    </li>
  );
}
