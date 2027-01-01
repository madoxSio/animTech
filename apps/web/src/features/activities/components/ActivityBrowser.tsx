'use client';

import type { ActivitySummary } from '@animtech/shared';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { FilterChips } from '@/components/filters/FilterChips';
import { FilterSelect } from '@/components/filters/FilterSelect';
import { Input } from '@/components/ui/input';
import { dayInParis, formatDayMonth } from '@/lib/format/week';
import { ActivityCard } from './ActivityCard';

const STATUSES = [
  { value: 'all', label: 'Tous les états' },
  { value: 'open', label: 'Avec des places' },
  { value: 'full', label: 'Complètes' },
  { value: 'closed', label: 'Closes' },
] as const;
type Status = (typeof STATUSES)[number]['value'];

const statusOf = (a: ActivitySummary): Status =>
  a.status === 'closed' ? 'closed' : a.remainingPlaces === 0 ? 'full' : 'open';

const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

export function ActivityBrowser({ activities, today }: { activities: ActivitySummary[]; today: string }) {
  const [day, setDay] = useState('all');
  const [status, setStatus] = useState<Status>('all');
  const [query, setQuery] = useState('');

  const days = [...new Set(activities.map((a) => dayInParis(a.startsAt)))].sort();
  const dayOptions = [
    { value: 'all', label: 'Tous les jours' },
    ...days
      .filter((d) => d >= today)
      .map((d) => ({ value: d, label: d === today ? 'Aujourd’hui' : formatDayMonth(d) })),
    ...(days.some((d) => d < today) ? [{ value: 'past', label: 'Passées' }] : []),
  ];

  const shown = activities.filter((a) => {
    const activityDay = dayInParis(a.startsAt);
    return (
      (day === 'all' || (day === 'past' ? activityDay < today : activityDay === day)) &&
      (status === 'all' || statusOf(a) === status) &&
      normalize(a.title).includes(normalize(query))
    );
  });

  return (
    <>
      <div className="mb-5 space-y-3">
        <FilterChips label="Filtrer par jour" options={dayOptions} value={day} onChange={setDay} />
        <div className="flex flex-wrap gap-2">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Chercher une activité"
              placeholder="Chercher"
              className="h-9 pl-8"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <FilterSelect label="Filtrer par état" options={STATUSES} value={status} onChange={setStatus} />
        </div>
      </div>
      <ul aria-label="Activités" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((a) => (
          <ActivityCard key={a.id} activity={a} />
        ))}
      </ul>
      {shown.length === 0 && (
        <p role="status" className="text-sm text-muted-foreground">
          Aucune activité ne correspond à ces filtres.
        </p>
      )}
    </>
  );
}
