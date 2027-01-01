'use client';

import type { PlanItemInput, PlanItemView } from '@animtech/shared';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { http } from '@/lib/api/client';
import { formatDay } from '@/lib/format/week';
import { usePlanAction } from '../hooks/use-plan-action';
import { fromItem } from '../lib/entries';
import { PlanItemForm } from './PlanItemForm';
import { WeekBoard } from './WeekBoard';

type Editing = { id: string | null; item: PlanItemInput };

const newItem = (day: string): PlanItemInput => ({
  day,
  startTime: '10:00',
  endTime: '11:30',
  title: '',
  location: '',
  ageGroup: 'all',
  notes: '',
});

interface PlanItemsBoardProps {
  week: string;
  items: PlanItemView[];
  version: number;
  /** Route qui enregistre la liste complète des créneaux. */
  saveTo: string;
  editable: boolean;
  saveHint: string;
}

export function PlanItemsBoard({ week, items, version, saveTo, editable, saveHint }: PlanItemsBoardProps) {
  const [editing, setEditing] = useState<Editing | null>(null);
  const { run, error, clearError, pending } = usePlanAction();
  const others = items.filter((i) => i.id !== editing?.id);

  function open(next: Editing | null) {
    clearError();
    setEditing(next);
  }

  async function save(next: PlanItemInput[]) {
    const body = JSON.stringify({ version, items: next });
    if (await run(() => http(saveTo, { method: 'PUT', body }))) setEditing(null);
  }

  if (!editable) return <WeekBoard week={week} entries={items.map((i) => fromItem(i))} />;

  return (
    <>
      <WeekBoard
        week={week}
        entries={items.map((i) => fromItem(i))}
        dayAction={(day) => (
          <Button
            variant="ghost"
            size="icon"
            disabled={pending}
            aria-label={`Ajouter un créneau ${formatDay(day)}`}
            onClick={() => open({ id: null, item: newItem(day) })}
          >
            <Plus />
          </Button>
        )}
        onSelect={(id) => {
          const item = items.find((i) => i.id === id);
          if (item) open({ id, item });
        }}
      />
      <Sheet open={editing !== null} onOpenChange={(next) => !next && open(null)}>
        <SheetContent className="data-[side=right]:w-full">
          <SheetHeader>
            <SheetTitle>{editing?.id ? 'Modifier le créneau' : 'Nouveau créneau'}</SheetTitle>
            <SheetDescription>{saveHint}</SheetDescription>
          </SheetHeader>
          {editing && (
            <PlanItemForm
              week={week}
              initial={editing.item}
              pending={pending}
              error={error}
              onSave={(item) => void save([...others, item])}
              onDelete={editing.id ? () => void save(others) : undefined}
            />
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
