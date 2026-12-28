'use client';

import type { NotificationItem } from '@animtech/shared';
import { type ReactNode, createContext, useCallback, useContext, useMemo, useState } from 'react';
import { http } from '@/lib/api/client';
import { useServerEvent } from '@/lib/realtime/event-stream';

interface NotificationsState {
  items: NotificationItem[];
  unread: number;
  latest: NotificationItem | null;
  markAllRead: () => Promise<void>;
  dismissLatest: () => void;
}

const NotificationsContext = createContext<NotificationsState | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [latest, setLatest] = useState<NotificationItem | null>(null);

  useServerEvent('notifications:snapshot', (snapshot) => {
    setItems(snapshot.items);
    setUnread(snapshot.unread);
  });

  useServerEvent('notification', (notification) => {
    setItems((prev) =>
      prev.some((n) => n.id === notification.id) ? prev : [notification, ...prev].slice(0, 20),
    );
    setUnread((n) => n + 1);
    setLatest(notification);
  });

  useServerEvent('notifications:read', () => {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnread(0);
  });

  const markAllRead = useCallback(async () => {
    setUnread(0);
    await http<void>('/notifications/read', { method: 'POST' });
  }, []);
  const dismissLatest = useCallback(() => setLatest(null), []);

  const value = useMemo(
    () => ({ items, unread, latest, markAllRead, dismissLatest }),
    [items, unread, latest, markAllRead, dismissLatest],
  );
  return <NotificationsContext value={value}>{children}</NotificationsContext>;
}

export function useNotifications(): NotificationsState {
  const value = useContext(NotificationsContext);
  if (!value) throw new Error('useNotifications doit être utilisé dans <NotificationsProvider>');
  return value;
}
