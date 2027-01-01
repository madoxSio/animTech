'use client';

import type { ChildOption, EnrollmentCandidate } from '@animtech/shared';
import { Search } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { ToggleChips } from '@/components/filters/ToggleChips';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AGE_GROUPS, type AgeGroup, fullName, inAgeGroup, matchesName } from '@/lib/search';

const HINTS: Record<string, string> = {
  ACTIVITY_FULL: 'Activité complète',
  SCHEDULE_CONFLICT: 'Déjà pris sur ce créneau',
  SUPERVISION_RATIO_EXCEEDED: 'Il faudrait un animateur de plus',
};

const AVAILABILITY = [{ value: 'available', label: 'Disponibles' }] as const;

type Candidate = ChildOption & Partial<EnrollmentCandidate>;

const hintOf = (c: Candidate) =>
  c.conflictTitle ? `Déjà sur « ${c.conflictTitle} »` : c.refusal ? HINTS[c.refusal] : null;

interface Props {
  candidates: Candidate[];
  pending: boolean;
  onEnroll: (child: ChildOption) => Promise<boolean>;
}

export function CandidatePicker({ candidates, pending, onEnroll }: Props) {
  const [query, setQuery] = useState('');
  const [ageGroup, setAgeGroup] = useState<AgeGroup | null>(null);
  const [availability, setAvailability] = useState<'available' | null>(null);

  const results = candidates
    .filter((c) => matchesName(c, query) && inAgeGroup(c.age, ageGroup) && !(availability && c.refusal))
    .sort((a, b) => Number(Boolean(a.refusal)) - Number(Boolean(b.refusal)));

  async function pick(child: ChildOption) {
    if (await onEnroll(child)) setQuery('');
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (query && results.length === 1 && !pending) void pick(results[0]!);
  }

  return (
    <div className="space-y-2">
      <form onSubmit={onSubmit} className="relative">
        <Search className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Jeune à inscrire"
          placeholder="Chercher un nom ou un prénom…"
          autoComplete="off"
          className="pl-8"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </form>
      <div className="flex flex-wrap gap-1.5">
        <ToggleChips
          label="Disponibilité"
          options={AVAILABILITY}
          value={availability}
          onChange={setAvailability}
        />
        <ToggleChips label="Âge" options={AGE_GROUPS} value={ageGroup} onChange={setAgeGroup} />
      </div>
      <ul
        aria-label="Résultats de la recherche"
        className="max-h-64 divide-y overflow-y-auto rounded-lg border"
      >
        {results.map((c) => {
          const hint = hintOf(c);
          return (
            <li key={c.id} className="flex items-center gap-2 px-2.5 py-1.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">
                  {fullName(c)} <span className="text-muted-foreground">({c.age} ans)</span>
                </p>
                {hint && <p className="truncate text-xs text-destructive">{hint}</p>}
              </div>
              <Button
                size="sm"
                variant={hint ? 'outline' : 'default'}
                disabled={pending}
                aria-label={`Inscrire ${fullName(c)}`}
                onClick={() => void pick(c)}
              >
                Inscrire
              </Button>
            </li>
          );
        })}
        {results.length === 0 && (
          <li className="px-2.5 py-3 text-sm text-muted-foreground">Aucun jeune ne correspond.</li>
        )}
      </ul>
    </div>
  );
}
