import type { RoomMember } from '@animtech/shared';
import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';

export function MemberList({
  members,
  action,
}: {
  members: RoomMember[];
  action?: (member: RoomMember) => ReactNode;
}) {
  return (
    <Card>
      <strong>En ligne ({members.length})</strong>
      <ul className="members" aria-label="Membres en ligne">
        {members.map((m) => (
          <li key={m.id}>
            ● {m.displayName} {action?.(m)}
          </li>
        ))}
      </ul>
    </Card>
  );
}
