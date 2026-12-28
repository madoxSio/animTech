'use client';

import type { RoomMember } from '@animtech/shared';
import { UserX } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export function KickButton({
  member,
  onKick,
}: {
  member: RoomMember;
  onKick: (reason: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await onKick(reason);
    setOpen(false);
    setReason('');
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground hover:text-destructive"
          aria-label={`Exclure ${member.displayName}`}
        >
          <UserX />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <form className="space-y-3" onSubmit={onSubmit} aria-label={`Exclure ${member.displayName}`}>
          <p className="text-sm font-medium">Exclure {member.displayName} du salon ?</p>
          <Input
            aria-label="Motif"
            placeholder="Motif (facultatif)"
            value={reason}
            maxLength={200}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="destructive" size="sm">
              Confirmer
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
