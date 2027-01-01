'use client';

import type { AgeGroup, PlanItemInput } from '@animtech/shared';
import { type FormEvent, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatDay, weekDays } from '@/lib/format/week';
import { AGE_GROUPS } from '../lib/labels';

const SELECT =
  'h-9 w-full rounded-lg border border-input bg-background px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm';

interface PlanItemFormProps {
  week: string;
  initial: PlanItemInput;
  pending: boolean;
  error: string | null;
  onSave: (item: PlanItemInput) => void;
  onDelete?: (() => void) | undefined;
}

export function PlanItemForm({ week, initial, pending, error, onSave, onDelete }: PlanItemFormProps) {
  const [item, setItem] = useState(initial);
  const set = (changes: Partial<PlanItemInput>) => setItem((prev) => ({ ...prev, ...changes }));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    onSave(item);
  }

  return (
    <form aria-label="Créneau" className="space-y-4 overflow-y-auto px-4 pb-6" onSubmit={onSubmit}>
      <div className="space-y-2">
        <Label htmlFor="item-title">Activité</Label>
        <Input
          id="item-title"
          className="h-9"
          value={item.title}
          onChange={(e) => set({ title: e.target.value })}
          maxLength={120}
          placeholder="Ex. Fresque collective"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="item-day">Jour</Label>
        <select
          id="item-day"
          className={SELECT}
          value={item.day}
          onChange={(e) => set({ day: e.target.value })}
        >
          {weekDays(week).map((day) => (
            <option key={day} value={day}>
              {formatDay(day)}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="item-start">Début</Label>
          <Input
            id="item-start"
            type="time"
            className="h-9"
            value={item.startTime}
            onChange={(e) => set({ startTime: e.target.value })}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="item-end">Fin</Label>
          <Input
            id="item-end"
            type="time"
            className="h-9"
            value={item.endTime}
            onChange={(e) => set({ endTime: e.target.value })}
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="item-age">Tranche d’âge</Label>
        <select
          id="item-age"
          className={SELECT}
          value={item.ageGroup}
          onChange={(e) => set({ ageGroup: e.target.value as AgeGroup })}
        >
          {Object.entries(AGE_GROUPS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="item-location">Lieu (facultatif)</Label>
        <Input
          id="item-location"
          className="h-9"
          value={item.location}
          onChange={(e) => set({ location: e.target.value })}
          maxLength={80}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="item-notes">Matériel, objectif, remarques (facultatif)</Label>
        <Textarea
          id="item-notes"
          value={item.notes}
          onChange={(e) => set({ notes: e.target.value })}
          rows={3}
          maxLength={500}
        />
      </div>
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex justify-between gap-2">
        {onDelete ? (
          <Button type="button" variant="destructive" size="lg" disabled={pending} onClick={onDelete}>
            Supprimer
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" size="lg" disabled={pending}>
          Enregistrer
        </Button>
      </div>
    </form>
  );
}
