import type { ActivitySummary } from '@animtech/shared';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { formatDateTime } from '@/lib/format/date';

export function ActivityCard({ activity: a }: { activity: ActivitySummary }) {
  return (
    <li>
      <Link href={`/activities/${a.id}`} className="card block">
        <div className="row">
          <strong>{a.title}</strong>
          <Badge tone={a.status === 'open' ? 'ok' : 'muted'}>
            {a.status === 'open' ? 'Ouverte' : 'Close'}
          </Badge>
        </div>
        <p className="muted">{formatDateTime(a.startsAt)}</p>
        <p>
          {a.remainingPlaces} place(s) sur {a.capacity} · {a.staffCount} animateur(s)
        </p>
      </Link>
    </li>
  );
}
