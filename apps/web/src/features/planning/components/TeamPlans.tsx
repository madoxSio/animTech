'use client';

import type { TeamPlanView } from '@animtech/shared';
import { useState } from 'react';
import { FilterChips } from '@/components/filters/FilterChips';
import { FilterSelect } from '@/components/filters/FilterSelect';
import { PlanCard } from './PlanCard';

const STATUSES = [
  { value: 'all', label: 'Tous les états' },
  { value: 'submitted', label: 'Prévus (à valider)' },
  { value: 'approved', label: 'Retenus (validés)' },
  { value: 'changes_requested', label: 'À modifier' },
  { value: 'missing', label: 'Pas encore envoyés' },
] as const;
type Status = (typeof STATUSES)[number]['value'];

export function TeamPlans({ team }: { team: TeamPlanView[] }) {
  const [author, setAuthor] = useState('all');
  const [status, setStatus] = useState<Status>('all');

  const shown = team.filter(
    (m) =>
      (author === 'all' || m.author.id === author) &&
      (status === 'all' || (m.plan?.status ?? 'missing') === status),
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <FilterChips
          label="Filtrer par animateur"
          options={[
            { value: 'all', label: 'Toute l’équipe' },
            ...team.map((m) => ({ value: m.author.id, label: m.author.displayName })),
          ]}
          value={author}
          onChange={setAuthor}
        />
        <FilterSelect label="Filtrer par état" options={STATUSES} value={status} onChange={setStatus} />
      </div>
      <ul aria-label="Plannings par animateur" className="space-y-4">
        {shown.map((m) =>
          m.plan ? (
            <PlanCard key={m.author.id} plan={m.plan} />
          ) : (
            <li key={m.author.id} className="rounded-xl border border-dashed p-4 text-sm">
              <span className="font-medium">{m.author.displayName}</span>{' '}
              <span className="text-muted-foreground">n’a pas encore envoyé de planning.</span>
            </li>
          ),
        )}
      </ul>
      {shown.length === 0 && (
        <p role="status" className="text-sm text-muted-foreground">
          Aucun planning ne correspond à ces filtres.
        </p>
      )}
    </>
  );
}
