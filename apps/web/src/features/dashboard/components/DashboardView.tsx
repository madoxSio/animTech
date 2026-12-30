'use client';

import type { DashboardSnapshot } from '@animtech/shared';
import { CalendarCheck, MessageSquare, UserCheck, Wifi } from 'lucide-react';
import Link from 'next/link';
import { type ComponentType, useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { formatDateTime, formatTime } from '@/lib/format/date';
import { initials } from '@/lib/format/initials';
import { useServerEvent } from '@/lib/realtime/event-stream';

function Kpi({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <Card size="sm" className="flex-row items-center gap-3 px-4">
      <span className="rounded-lg bg-primary/10 p-2 text-primary">
        <Icon className="size-5" />
      </span>
      <div>
        <div className="text-2xl font-semibold tabular-nums">{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </Card>
  );
}

export function DashboardView({ initial }: { initial: DashboardSnapshot }) {
  const [dashboard, setDashboard] = useState(initial);
  useServerEvent('dashboard', setDashboard);

  const { activities, online } = dashboard;
  const sum = (pick: (a: (typeof activities)[number]) => number) =>
    activities.reduce((n, a) => n + pick(a), 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Connectés" value={online.length} icon={Wifi} />
        <Kpi
          label="Activités ouvertes"
          value={activities.filter((a) => a.status === 'open').length}
          icon={CalendarCheck}
        />
        <Kpi label="Présents dans les salons" value={sum((a) => a.present)} icon={UserCheck} />
        <Kpi label="Messages du jour" value={sum((a) => a.messagesToday)} icon={MessageSquare} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <Card className="py-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm" aria-label="Activités en cours">
              <thead className="border-b text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Activité</th>
                  <th className="px-4 py-3 font-medium">Places</th>
                  <th className="px-4 py-3 font-medium">Présents</th>
                  <th className="px-4 py-3 font-medium">Messages</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {activities.map((a) => (
                  <tr key={a.id} aria-label={a.title}>
                    <td className="px-4 py-3">
                      <Link href={`/activities/${a.id}`} className="font-medium hover:text-primary">
                        {a.title}
                      </Link>
                      <div className="text-xs text-muted-foreground">{formatDateTime(a.startsAt)}</div>
                    </td>
                    <td className="px-4 py-3">
                      {a.status === 'closed' ? (
                        <Badge variant="secondary">Close</Badge>
                      ) : (
                        <div className="w-24 space-y-1">
                          <span className="tabular-nums">
                            {a.capacity - a.remainingPlaces}/{a.capacity}
                          </span>
                          <Progress
                            value={((a.capacity - a.remainingPlaces) / a.capacity) * 100}
                            className="h-1"
                          />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{a.present}</td>
                    <td className="px-4 py-3 tabular-nums">{a.messagesToday}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <span className="size-2 rounded-full bg-success" /> Connectés ({online.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2" aria-label="Utilisateurs connectés">
              {online.map((u) => (
                <li key={u.id} className="flex items-center gap-2 text-sm">
                  <Avatar className="size-7">
                    <AvatarFallback className="text-xs">{initials(u.displayName)}</AvatarFallback>
                  </Avatar>
                  {u.displayName}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
      <p className="text-xs text-muted-foreground">
        Mis à jour en direct · {formatTime(dashboard.generatedAt)}
      </p>
    </div>
  );
}
