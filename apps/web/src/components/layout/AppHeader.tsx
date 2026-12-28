import type { AuthUser } from '@animtech/shared';
import Link from 'next/link';
import { LogoutButton } from '@/features/auth/components/LogoutButton';
import { MessagesLink } from '@/features/messages/components/MessagesLink';
import { NotificationBell } from '@/features/notifications/components/NotificationBell';

const ROLE_LABEL: Record<AuthUser['role'], string> = { animateur: 'Animateur', direction: 'Direction' };

export function AppHeader({ user }: { user: AuthUser }) {
  return (
    <header className="stack header">
      <div className="row">
        <Link href="/activities">
          <strong>animTech</strong>
        </Link>
        <span className="muted">
          {user.displayName} · {ROLE_LABEL[user.role]}
        </span>
        <NotificationBell />
        <LogoutButton />
      </div>
      <nav className="nav" aria-label="Navigation principale">
        <Link href="/activities">Activités</Link>
        <Link href="/news">Actus</Link>
        <MessagesLink />
        {user.role === 'direction' && <Link href="/dashboard">Tableau de bord</Link>}
      </nav>
    </header>
  );
}
