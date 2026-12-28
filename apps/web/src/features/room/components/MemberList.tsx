import type { RoomMember } from '@animtech/shared';
import { Card } from '@/components/ui/Card';

export function MemberList({ members }: { members: RoomMember[] }) {
  return (
    <Card>
      <strong>En ligne ({members.length})</strong>
      <ul className="members" aria-label="Membres en ligne">
        {members.map((m) => (
          <li key={m.id}>● {m.displayName}</li>
        ))}
      </ul>
    </Card>
  );
}
