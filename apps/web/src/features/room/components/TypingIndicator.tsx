import type { RoomMember } from '@animtech/shared';

function label(typists: RoomMember[]): string {
  const [first, second] = typists;
  if (!first) return '';
  if (!second) return `${first.displayName} est en train d’écrire…`;
  if (typists.length === 2) return `${first.displayName} et ${second.displayName} sont en train d’écrire…`;
  return 'Plusieurs personnes sont en train d’écrire…';
}

export function TypingIndicator({ typists }: { typists: RoomMember[] }) {
  return (
    <p className="muted typing" aria-live="polite" data-testid="typing">
      {label(typists)}
    </p>
  );
}
