import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { UserMenu } from '@/components/layout/UserMenu';
import { UserProvider } from '@/features/auth/context/user-context';
import { DirectMessageToast } from '@/features/messages/components/DirectMessageToast';
import { DirectMessagesProvider } from '@/features/messages/context/direct-messages-context';
import { AppNav } from '@/features/navigation/components/AppNav';
import { NotificationBell } from '@/features/notifications/components/NotificationBell';
import { NotificationToast } from '@/features/notifications/components/NotificationToast';
import { NotificationsProvider } from '@/features/notifications/context/notifications-context';
import { currentUser } from '@/lib/api/session';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();

  return (
    <UserProvider user={user}>
      <NotificationsProvider>
        <DirectMessagesProvider>
          <AppShell
            nav={<AppNav user={user} />}
            actions={
              <>
                <NotificationBell />
                <UserMenu user={user} />
              </>
            }
          >
            {children}
          </AppShell>
          <NotificationToast />
          <DirectMessageToast />
        </DirectMessagesProvider>
      </NotificationsProvider>
    </UserProvider>
  );
}
