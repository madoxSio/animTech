'use client';

import type { RoomMember } from '@animtech/shared';
import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/Button';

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

  if (!open) {
    return (
      <Button variant="link" aria-label={`Exclure ${member.displayName}`} onClick={() => setOpen(true)}>
        Exclure
      </Button>
    );
  }

  return (
    <form className="row kick-form" onSubmit={onSubmit} aria-label={`Exclure ${member.displayName}`}>
      <input
        aria-label="Motif"
        placeholder="Motif (facultatif)"
        value={reason}
        maxLength={200}
        onChange={(e) => setReason(e.target.value)}
      />
      <Button type="submit">Confirmer</Button>
      <Button variant="link" onClick={() => setOpen(false)}>
        Annuler
      </Button>
    </form>
  );
}
