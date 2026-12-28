import type { ReactNode } from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { UserProvider } from '@/features/auth/context/user-context';
import { NotificationToast } from '@/features/notifications/components/NotificationToast';
import { NotificationsProvider } from '@/features/notifications/context/notifications-context';
import { currentUser } from '@/lib/api/session';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();

  return (
    <UserProvider user={user}>
      <NotificationsProvider>
        <div className="layout">
          <AppHeader user={user} />
          <main>{children}</main>
        </div>
        <NotificationToast />
      </NotificationsProvider>
    </UserProvider>
  );
}
