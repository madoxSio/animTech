import type { ReactNode } from 'react';
import { ConnectionBanner } from './ConnectionBanner';
import { Logo } from './Logo';

interface AppShellProps {
  nav: ReactNode;
  actions: ReactNode;
  children: ReactNode;
}

export function AppShell({ nav, actions, children }: AppShellProps) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <aside className="md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:border-r md:bg-card">
        <div className="hidden h-14 items-center px-5 md:flex">
          <Logo />
        </div>
        {nav}
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col pb-16 md:pb-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur md:px-6">
          <Logo className="md:hidden" />
          <div className="ml-auto flex items-center gap-1">{actions}</div>
        </header>
        <ConnectionBanner />
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
