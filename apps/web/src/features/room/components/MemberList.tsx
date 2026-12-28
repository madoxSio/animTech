import type { RoomMember } from '@animtech/shared';
import type { ReactNode } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { initials } from '@/lib/format/initials';

export function MemberList({
  members,
  action,
}: {
  members: RoomMember[];
  action?: (member: RoomMember) => ReactNode;
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <span className="size-2 rounded-full bg-success" /> En ligne ({members.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2" aria-label="Membres en ligne">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-2 text-sm">
              <Avatar className="size-7">
                <AvatarFallback className="text-xs">{initials(m.displayName)}</AvatarFallback>
              </Avatar>
              <span className="flex-1 truncate">{m.displayName}</span>
              {action?.(m)}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
