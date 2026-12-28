'use client';

import type { RoomMember } from '@animtech/shared';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export function BannedList({ banned, onUnban }: { banned: RoomMember[]; onUnban: (userId: string) => void }) {
  if (banned.length === 0) return null;
  return (
    <Card>
      <strong>Exclus de ce salon ({banned.length})</strong>
      <ul className="roster" aria-label="Exclus">
        {banned.map((m) => (
          <li key={m.id} className="row">
            <span>{m.displayName}</span>
            <Button variant="link" aria-label={`Réintégrer ${m.displayName}`} onClick={() => onUnban(m.id)}>
              Réintégrer
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
