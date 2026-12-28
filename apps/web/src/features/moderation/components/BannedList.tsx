'use client';

import type { RoomMember } from '@animtech/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function BannedList({ banned, onUnban }: { banned: RoomMember[]; onUnban: (userId: string) => void }) {
  if (banned.length === 0) return null;
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="text-sm">Exclus de ce salon ({banned.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-1" aria-label="Exclus">
          {banned.map((m) => (
            <li key={m.id} className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground line-through decoration-muted-foreground/50">
                {m.displayName}
              </span>
              <Button
                variant="link"
                size="sm"
                aria-label={`Réintégrer ${m.displayName}`}
                onClick={() => onUnban(m.id)}
              >
                Réintégrer
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
