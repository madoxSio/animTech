'use client';

import type { AgeGroup } from '@animtech/shared';
import { useState } from 'react';
import { FilterChips } from '@/components/filters/FilterChips';
import { FilterSelect } from '@/components/filters/FilterSelect';
import { Button } from '@/components/ui/button';
import { formatDay, weekDays } from '@/lib/format/week';
import type { BoardEntry } from '../lib/entries';
import { AGE_GROUPS } from '../lib/labels';
import { WeekBoard } from './WeekBoard';

const STATES = [
  { value: 'approved', label: 'Retenu' },
  { value: 'planned', label: 'Prévu' },
  { value: 'all', label: 'Les deux' },
] as const;
type State = (typeof STATES)[number]['value'];

const AGES = [
  { value: 'all', label: 'Âge' },
  ...Object.entries(AGE_GROUPS)
    .filter(([value]) => value !== 'all')
    .map(([value, label]) => ({ value: value as AgeGroup, label })),
];

const NO_FILTER = { weekday: 'all', author: 'all', age: 'all' as AgeGroup };

interface WeekExplorerProps {
  week: string;
  entries: BoardEntry[];
  /** La direction voit aussi les plannings envoyés mais pas encore validés. */
  withPlanned: boolean;
}

export function WeekExplorer({ week, entries, withPlanned }: WeekExplorerProps) {
  const [state, setState] = useState<State>('approved');
  const [filters, setFilters] = useState(NO_FILTER);
  const set = (changes: Partial<typeof NO_FILTER>) => setFilters((prev) => ({ ...prev, ...changes }));

  const days = weekDays(week);
  const day = filters.weekday === 'all' ? null : days[Number(filters.weekday)]!;
  const authors = [...new Set(entries.flatMap((e) => e.author ?? []))].sort();
  if (filters.author !== 'all' && !authors.includes(filters.author)) authors.push(filters.author);

  const shown = entries.filter(
    (e) =>
      (state === 'all' || Boolean(e.planned) === (state === 'planned')) &&
      (!day || e.day === day) &&
      (filters.author === 'all' || e.author === filters.author) &&
      (filters.age === 'all' || e.ageGroup === filters.age || e.ageGroup === 'all'),
  );
  const filtered = filters !== NO_FILTER;

  return (
    <>
      <div className="mb-4 space-y-3">
        {withPlanned && (
          <FilterChips label="Prévu ou retenu" options={STATES} value={state} onChange={setState} />
        )}
        <div className="flex flex-wrap gap-2">
          <FilterSelect
            label="Filtrer par jour"
            options={[
              { value: 'all', label: 'Jour' },
              ...days.map((d, i) => ({ value: String(i), label: formatDay(d) })),
            ]}
            value={filters.weekday}
            onChange={(weekday) => set({ weekday })}
          />
          <FilterSelect
            label="Filtrer par animateur"
            options={[{ value: 'all', label: 'Animateur' }, ...authors.map((a) => ({ value: a, label: a }))]}
            value={filters.author}
            onChange={(author) => set({ author })}
          />
          <FilterSelect
            label="Filtrer par âge"
            options={AGES}
            value={filters.age}
            onChange={(age) => set({ age: age as AgeGroup })}
          />
          {filtered && (
            <Button variant="ghost" size="lg" onClick={() => setFilters(NO_FILTER)}>
              Effacer les filtres
            </Button>
          )}
        </div>
      </div>
      <WeekBoard week={week} entries={shown} onlyDay={day} />
    </>
  );
}
