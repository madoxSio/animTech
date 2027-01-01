'use client';

import type { ChildListItem } from '@animtech/shared';
import { ChevronRight, Search } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ToggleChips } from '@/components/filters/ToggleChips';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { AGE_GROUPS, type AgeGroup, fullName, inAgeGroup, matchesName } from '@/lib/search';

const ENROLLMENT = [
  { value: 'enrolled', label: 'Inscrits à venir' },
  { value: 'none', label: 'Sans inscription' },
] as const;
const FILES = [
  { value: 'incomplete', label: 'Dossier incomplet' },
  { value: 'complete', label: 'Dossier complet' },
] as const;

export function ChildDirectory({ childList }: { childList: ChildListItem[] }) {
  const [query, setQuery] = useState('');
  const [ageGroup, setAgeGroup] = useState<AgeGroup | null>(null);
  const [enrollment, setEnrollment] = useState<'enrolled' | 'none' | null>(null);
  const [file, setFile] = useState<'incomplete' | 'complete' | null>(null);

  const results = childList.filter(
    (c) =>
      matchesName(c, query) &&
      inAgeGroup(c.age, ageGroup) &&
      (enrollment === null || (enrollment === 'enrolled') === c.upcomingCount > 0) &&
      (file === null || (file === 'incomplete') === c.missing.length > 0),
  );

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Chercher un jeune"
          placeholder="Nom ou prénom…"
          autoComplete="off"
          className="pl-8"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <ToggleChips label="Âge" options={AGE_GROUPS} value={ageGroup} onChange={setAgeGroup} />
        <ToggleChips label="Inscriptions" options={ENROLLMENT} value={enrollment} onChange={setEnrollment} />
        <ToggleChips label="Dossier" options={FILES} value={file} onChange={setFile} />
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {results.length} jeune(s)
      </p>
      <ul aria-label="Jeunes" className="divide-y rounded-xl bg-card ring-1 ring-foreground/10">
        {results.map((c) => (
          <li key={c.id}>
            <Link
              href={`/children/${c.id}`}
              className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{fullName(c)}</p>
                <p className="text-sm text-muted-foreground">
                  {c.age} ans ·{' '}
                  {c.upcomingCount > 0 ? `${c.upcomingCount} activité(s) à venir` : 'aucune activité à venir'}
                </p>
              </div>
              {c.missing.length > 0 && <Badge variant="outline">Dossier incomplet</Badge>}
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
        {results.length === 0 && (
          <li className="px-4 py-6 text-center text-sm text-muted-foreground">Aucun jeune ne correspond.</li>
        )}
      </ul>
    </div>
  );
}
