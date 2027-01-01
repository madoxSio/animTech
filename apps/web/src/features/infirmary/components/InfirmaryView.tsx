'use client';

import type { ChildOption, InfirmarySnapshot } from '@animtech/shared';
import { Plus, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useUser } from '@/features/auth/context/user-context';
import { useInfirmary } from '../hooks/use-infirmary';
import { CareForm } from './CareForm';
import { type CareFilterState, CareFilters, NO_FILTER, matchesFilter } from './CareFilters';
import { CareTable } from './CareTable';
import { EmergencyCard } from './EmergencyCard';
import { InfoCard } from './InfoCard';

interface Props {
  initial: InfirmarySnapshot;
  childOptions: ChildOption[];
}

export function InfirmaryView({ initial, childOptions }: Props) {
  const user = useUser();
  const { info, records, record, followUp, saveInfo } = useInfirmary(initial);
  const [adding, setAdding] = useState(false);
  const [filter, setFilter] = useState<CareFilterState>(NO_FILTER);

  const childById = new Map(childOptions.map((c) => [c.id, c]));
  const shown = records.filter((r) => matchesFilter(r, childById.get(r.childId), filter));
  const pending = records.filter((r) => r.pendingCalls.length > 0).length;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0 space-y-4">
        <Alert role="note">
          <TriangleAlert />
          <AlertTitle>Version de test : données fictives uniquement</AlertTitle>
          <AlertDescription>
            Ne saisis aucun vrai jeune ni aucun vrai soin : ce sont des données de santé.
          </AlertDescription>
        </Alert>
        {pending > 0 && (
          <Alert variant="destructive" aria-label="Appels à faire">
            <TriangleAlert />
            <AlertTitle>{pending} passage(s) avec un appel à faire</AlertTitle>
            <AlertDescription>Les cases en rouge du tableau indiquent qui appeler.</AlertDescription>
          </Alert>
        )}

        {adding ? (
          <CareForm childOptions={childOptions} onSubmit={record} onClose={() => setAdding(false)} />
        ) : (
          <Button className="w-full sm:w-auto" onClick={() => setAdding(true)}>
            <Plus /> Noter un soin
          </Button>
        )}

        <CareFilters filter={filter} onChange={setFilter} shown={shown.length} total={records.length} />
        <CareTable records={shown} childById={childById} onFollowUp={followUp} />
        <p className="text-xs text-muted-foreground">
          {user.role === 'direction'
            ? 'La direction voit tout le carnet.'
            : 'Tu vois les soins des dernières 24 heures et tous ceux que tu as notés. La direction voit tout le carnet.'}
        </p>
      </div>

      <div className="space-y-4">
        <EmergencyCard />
        <InfoCard info={info} editable={user.role === 'direction'} onSave={saveInfo} />
      </div>
    </div>
  );
}
