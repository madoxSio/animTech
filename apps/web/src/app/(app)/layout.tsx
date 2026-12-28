import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { UserProvider } from '@/features/auth/context/user-context';
import { DirectMessageToast } from '@/features/messages/components/DirectMessageToast';
import { DirectMessagesProvider } from '@/features/messages/context/direct-messages-context';
import { NotificationToast } from '@/features/notifications/components/NotificationToast';
import { NotificationsProvider } from '@/features/notifications/context/notifications-context';
import { currentUser } from '@/lib/api/session';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();

  return (
    <UserProvider user={user}>
      <NotificationsProvider>
        <DirectMessagesProvider>
          <AppShell user={user}>{children}</AppShell>
          <NotificationToast />
          <DirectMessageToast />
        </DirectMessagesProvider>
      </NotificationsProvider>
    </UserProvider>
  );
}
