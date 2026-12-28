import type { AuthUser } from '@animtech/shared';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { UserProvider } from '@/features/auth/context/user-context';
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
        <AppHeader user={user} />
        <main>{children}</main>
      </div>
    </UserProvider>
  );
}
