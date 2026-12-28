import type { AuthUser } from '@animtech/shared';
import Link from 'next/link';
import { LogoutButton } from '@/features/auth/components/LogoutButton';

const ROLE_LABEL: Record<AuthUser['role'], string> = { animateur: 'Animateur', direction: 'Direction' };

export function AppHeader({ user }: { user: AuthUser }) {
  return (
    <header className="row">
      <Link href="/activities">
        <strong>animTech</strong>
      </Link>
      <span className="muted">
        {user.displayName} · {ROLE_LABEL[user.role]}
      </span>
      <LogoutButton />
    </header>
  );
}
