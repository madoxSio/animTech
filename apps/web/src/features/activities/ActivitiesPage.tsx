import type { ActivitySummary } from '@animtech/shared';
import { useEffect, useState } from 'react';
import { http } from '../../api/http';

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

export function ActivitiesPage() {
  const [activities, setActivities] = useState<ActivitySummary[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    http<ActivitySummary[]>('/activities')
      .then(setActivities)
      .catch(() => setError(true));
  }, []);

  if (error) return <p className="error">Impossible de charger les activités.</p>;
  if (!activities) return <p>Chargement…</p>;

  return (
    <ul className="stack">
      {activities.map((a) => (
        <li key={a.id} className="card">
          <div className="row">
            <strong>{a.title}</strong>
            <span className={`badge ${a.status}`}>{a.status === 'open' ? 'Ouverte' : 'Close'}</span>
          </div>
          <p className="muted">{dateFormat.format(new Date(a.startsAt))}</p>
          <p>
            {a.remainingPlaces} place(s) sur {a.capacity} · {a.staffCount} animateur(s)
          </p>
        </li>
      ))}
    </ul>
  );
}
