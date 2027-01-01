'use client';

import type { CareRecordItem, ChildOption } from '@animtech/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toDayKey } from '@/lib/format/date';
import { selectClass } from './fields';

const has = (r: CareRecordItem, kind: string) => r.followUps.some((f) => f.kind === kind);

const KINDS = {
  all: { label: 'Tous les soins', match: () => true },
  pending: { label: 'Appel à faire', match: (r: CareRecordItem) => r.pendingCalls.length > 0 },
  samu: { label: 'SAMU appelé', match: (r: CareRecordItem) => has(r, 'samu_called') },
  firefighters: { label: 'Pompiers intervenus', match: (r: CareRecordItem) => has(r, 'firefighters_came') },
  medication: { label: 'Médicament donné', match: (r: CareRecordItem) => r.medication !== null },
};
type Kind = keyof typeof KINDS;

export interface CareFilterState {
  search: string;
  day: string;
  kind: Kind;
}
export const NO_FILTER: CareFilterState = { search: '', day: '', kind: 'all' };

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

export function matchesFilter(
  record: CareRecordItem,
  child: ChildOption | undefined,
  { search, day, kind }: CareFilterState,
): boolean {
  if (day && toDayKey(record.occurredAt) !== day) return false;
  if (!KINDS[kind].match(record)) return false;
  const name = normalize(`${child?.firstName ?? ''} ${child?.lastName ?? ''}`);
  return normalize(search)
    .split(/\s+/)
    .every((word) => name.includes(word));
}

interface Props {
  filter: CareFilterState;
  onChange: (filter: CareFilterState) => void;
  shown: number;
  total: number;
}

export function CareFilters({ filter, onChange, shown, total }: Props) {
  const active = filter.search !== '' || filter.day !== '' || filter.kind !== 'all';

  return (
    <div className="grid grid-cols-2 items-center gap-2 sm:grid-cols-3" role="search" aria-label="Filtres">
      <Input
        type="search"
        aria-label="Rechercher un jeune"
        placeholder="Nom ou prénom…"
        className="col-span-2 sm:col-span-1"
        value={filter.search}
        onChange={(e) => onChange({ ...filter, search: e.target.value })}
      />
      <Input
        type="date"
        aria-label="Jour"
        value={filter.day}
        onChange={(e) => onChange({ ...filter, day: e.target.value })}
      />
      <select
        aria-label="Type"
        className={selectClass}
        value={filter.kind}
        onChange={(e) => onChange({ ...filter, kind: e.target.value as Kind })}
      >
        {Object.entries(KINDS).map(([kind, { label }]) => (
          <option key={kind} value={kind}>
            {label}
          </option>
        ))}
      </select>
      {active && (
        <p className="col-span-full text-xs text-muted-foreground">
          {shown} sur {total}{' '}
          <Button variant="link" size="sm" onClick={() => onChange(NO_FILTER)}>
            Effacer les filtres
          </Button>
        </p>
      )}
    </div>
  );
}
