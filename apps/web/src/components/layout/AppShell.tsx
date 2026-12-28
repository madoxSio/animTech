import type { AuthUser } from '@animtech/shared';
import type { ReactNode } from 'react';
import { NotificationBell } from '@/features/notifications/components/NotificationBell';
import { ConnectionBanner } from './ConnectionBanner';
import { Logo } from './Logo';
import { MainNav } from './MainNav';
import { UserMenu } from './UserMenu';

export function AppShell({ user, children }: { user: AuthUser; children: ReactNode }) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <aside className="md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:border-r md:bg-card">
        <div className="hidden h-14 items-center px-5 md:flex">
          <Logo />
        </div>
        <MainNav user={user} />
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col pb-16 md:pb-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur md:px-6">
          <Logo className="md:hidden" />
          <div className="ml-auto flex items-center gap-1">
            <NotificationBell />
            <UserMenu user={user} />
          </div>
        </header>
        <ConnectionBanner />
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
