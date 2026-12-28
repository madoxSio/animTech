import type { AuthUser } from '@animtech/shared';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { LogoutButton } from '@/features/auth/LogoutButton';
import { UserProvider } from '@/features/auth/user-context';
import { ApiError, serverFetch } from '@/lib/api/server';

async function currentUser(): Promise<AuthUser> {
  try {
    return await serverFetch<AuthUser>('/auth/me');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect('/login');
    throw error;
  }
}

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();

  return (
    <UserProvider user={user}>
      <div className="layout">
        <header className="row">
          <Link href="/activities">
            <strong>animTech</strong>
          </Link>
          <span className="muted">
            {user.displayName} · {user.role}
          </span>
          <LogoutButton />
        </header>
        <main>{children}</main>
      </div>
    </UserProvider>
  );
}
