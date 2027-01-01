import type { ActivitySummary } from '@animtech/shared';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDateTime, formatTime } from '@/lib/format/date';

function ActivityLines({ label, activities }: { label: string; activities: ActivitySummary[] }) {
  return (
    <ul aria-label={label} className="divide-y">
      {activities.map((a) => (
        <li key={a.id}>
          <Link
            href={`/activities/${a.id}`}
            className="flex flex-wrap justify-between gap-x-3 py-2 hover:underline"
          >
            <span className="font-medium">{a.title}</span>
            <span className="text-muted-foreground">
              {formatDateTime(a.startsAt)} → {formatTime(a.endsAt)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ChildPlanning({ upcoming, past }: { upcoming: ActivitySummary[]; past: ActivitySummary[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Planning</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {upcoming.length > 0 ? (
          <ActivityLines label="Activités à venir" activities={upcoming} />
        ) : (
          <p className="text-muted-foreground">Aucune activité à venir.</p>
        )}
        {past.length > 0 && (
          <details>
            <summary className="cursor-pointer text-muted-foreground">
              Activités passées ({past.length})
            </summary>
            <ActivityLines label="Activités passées" activities={past} />
          </details>
        )}
      </CardContent>
    </Card>
  );
}
