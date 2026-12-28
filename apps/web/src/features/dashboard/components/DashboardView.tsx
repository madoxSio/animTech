'use client';

import type { DashboardSnapshot } from '@animtech/shared';
import Link from 'next/link';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { formatDateTime, formatTime } from '@/lib/format/date';
import { useServerEvent } from '@/lib/realtime/event-stream';

export function DashboardView({ initial }: { initial: DashboardSnapshot }) {
  const [dashboard, setDashboard] = useState(initial);
  useServerEvent('dashboard', setDashboard);

  return (
    <div className="stack">
      <Card>
        <strong>Connectés ({dashboard.online.length})</strong>
        <ul className="members" aria-label="Utilisateurs connectés">
          {dashboard.online.map((u) => (
            <li key={u.id}>● {u.displayName}</li>
          ))}
        </ul>
      </Card>

      <Card>
        <table className="table" aria-label="Activités en cours">
          <thead>
            <tr>
              <th>Activité</th>
              <th>Places</th>
              <th>Présents</th>
              <th>Messages du jour</th>
            </tr>
          </thead>
          <tbody>
            {dashboard.activities.map((a) => (
              <tr key={a.id} aria-label={a.title}>
                <td>
                  <Link href={`/activities/${a.id}`} className="link">
                    {a.title}
                  </Link>
                  <div className="muted">{formatDateTime(a.startsAt)}</div>
                </td>
                <td>
                  {a.status === 'closed' ? (
                    <Badge tone="muted">Close</Badge>
                  ) : (
                    <span>
                      {a.capacity - a.remainingPlaces}/{a.capacity}
                    </span>
                  )}
                </td>
                <td data-label="Présents">{a.present}</td>
                <td data-label="Messages">{a.messagesToday}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <p className="muted">Mis à jour à {formatTime(dashboard.generatedAt)}</p>
    </div>
  );
}
