'use client';

import type { AddFollowUpRequest, CareRecordItem, ChildOption, FollowUpKind } from '@animtech/shared';
import { Fragment, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatDateTime } from '@/lib/format/date';
import { FollowUpPanel } from './FollowUpPanel';

const COLUMNS = ['Nom', 'Prénom', 'Âge', 'Soins', 'SAMU', 'Pompiers', 'Famille', 'Noté', ''];
const cell = 'md:px-3 md:py-3 md:align-top';

function YesNo({ record, kind, todo }: { record: CareRecordItem; kind: FollowUpKind; todo?: string }) {
  if (record.followUps.some((f) => f.kind === kind)) return <Badge>Oui</Badge>;
  if (todo && record.pendingCalls.some((call) => call === kind)) {
    return <Badge variant="destructive">{todo}</Badge>;
  }
  return <Badge variant="secondary">Non</Badge>;
}

interface Props {
  records: CareRecordItem[];
  childById: Map<string, ChildOption>;
  onFollowUp: (recordId: string, input: AddFollowUpRequest) => Promise<void>;
}

export function CareTable({ records, childById, onFollowUp }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);

  if (records.length === 0) return <p className="text-sm text-muted-foreground">Aucun soin à afficher.</p>;

  return (
    <Card className="py-0">
      <table role="table" className="block w-full text-sm md:table" aria-label="Carnet d’infirmerie">
        <thead
          role="rowgroup"
          className="sr-only border-b text-left text-xs text-muted-foreground md:not-sr-only"
        >
          <tr role="row">
            {COLUMNS.map((title) => (
              <th key={title} role="columnheader" scope="col" className="px-3 py-3 font-medium">
                {title || <span className="sr-only">Suivi</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block divide-y md:table-row-group">
          {records.map((r) => {
            const child = childById.get(r.childId);
            const name = child ? `${child.firstName} ${child.lastName}`.trim() : 'Jeune';
            const open = openId === r.id;
            return (
              <Fragment key={r.id}>
                <tr
                  role="row"
                  aria-label={name}
                  className="flex flex-wrap items-center gap-x-2 gap-y-2 p-4 md:table-row md:p-0"
                >
                  <td role="cell" className={`${cell} font-medium`}>
                    {child?.lastName}
                  </td>
                  <td role="cell" className={`${cell} font-medium`}>
                    {child?.firstName ?? 'Jeune'}
                  </td>
                  <td role="cell" className={`${cell} whitespace-nowrap text-muted-foreground`}>
                    {child && `${child.age} ans`}
                  </td>
                  <td role="cell" className={`${cell} basis-full space-y-1 md:min-w-48`}>
                    <p className="whitespace-pre-line">{r.care}</p>
                    {r.medication && <p>Médicament : {r.medication}</p>}
                    <p className="text-xs whitespace-pre-line text-muted-foreground">{r.circumstances}</p>
                  </td>
                  <td role="cell" className={cell}>
                    <span className="mr-1 text-xs text-muted-foreground md:hidden">SAMU</span>
                    <YesNo record={r} kind="samu_called" todo="À appeler" />
                  </td>
                  <td role="cell" className={cell}>
                    <span className="mr-1 text-xs text-muted-foreground md:hidden">Pompiers</span>
                    <YesNo record={r} kind="firefighters_came" />
                  </td>
                  <td role="cell" className={cell}>
                    <span className="mr-1 text-xs text-muted-foreground md:hidden">Famille</span>
                    <YesNo record={r} kind="family_informed" todo="À prévenir" />
                  </td>
                  <td
                    role="cell"
                    className={`${cell} flex-1 basis-3/5 text-xs text-muted-foreground md:min-w-28`}
                  >
                    {formatDateTime(r.occurredAt)} · {r.recordedBy.displayName}
                  </td>
                  <td role="cell" className={cell}>
                    <Button
                      variant="outline"
                      size="sm"
                      aria-expanded={open}
                      aria-label={`Suivi de ${name}`}
                      onClick={() => setOpenId(open ? null : r.id)}
                    >
                      Suivi
                    </Button>
                  </td>
                </tr>
                {open && (
                  <tr role="row" className="block md:table-row">
                    <td role="cell" colSpan={COLUMNS.length} className="block bg-muted/50 p-4 md:table-cell">
                      <FollowUpPanel record={r} onSubmit={(input) => onFollowUp(r.id, input)} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}
