import type { ActivitySummary } from '@animtech/shared';
import Link from 'next/link';

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Paris',
});

export function ActivityCard({ activity: a }: { activity: ActivitySummary }) {
  return (
    <li>
      <Link href={`/activities/${a.id}`} className="card block">
        <div className="row">
          <strong>{a.title}</strong>
          <span className={`badge ${a.status}`}>{a.status === 'open' ? 'Ouverte' : 'Close'}</span>
        </div>
        <p className="muted">{dateFormat.format(new Date(a.startsAt))}</p>
        <p>
          {a.remainingPlaces} place(s) sur {a.capacity} · {a.staffCount} animateur(s)
        </p>
      </Link>
    </li>
  );
}
