'use client';

import type { Contact, DirectMessage } from '@animtech/shared';
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useUser } from '@/features/auth/context/user-context';
import { getSocket } from '@/lib/realtime/socket';

interface DirectMessagesState {
  contacts: Contact[] | null;
  unreadTotal: number;
  latest: DirectMessage | null;
  dismissLatest: () => void;
  setActive: (userId: string | null) => void;
  markRead: (userId: string) => void;
}

const DirectMessagesContext = createContext<DirectMessagesState | null>(null);

const withUnread = (contacts: Contact[] | null, userId: string, unread: (n: number) => number) =>
  contacts?.map((c) => (c.id === userId ? { ...c, unread: unread(c.unread) } : c)) ?? null;

export function DirectMessagesProvider({ children }: { children: ReactNode }) {
  const me = useUser();
  const [contacts, setContacts] = useState<Contact[] | null>(null);
  const [latest, setLatest] = useState<DirectMessage | null>(null);
  const active = useRef<string | null>(null);

  useEffect(() => {
    const socket = getSocket();
    const load = () =>
      socket.emit('dm:contacts', (res) => {
        if (res.ok) setContacts(res.data);
      });

    const onMessage = (message: DirectMessage) => {
      if (message.from.id === me.id || active.current === message.from.id) return;
      setContacts((prev) => withUnread(prev, message.from.id, (n) => n + 1));
      setLatest(message);
    };
    const onRead = ({ withUserId }: { withUserId: string }) =>
      setContacts((prev) => withUnread(prev, withUserId, () => 0));

    socket.on('connect', load);
    socket.on('dm:message', onMessage);
    socket.on('dm:read', onRead);
    if (socket.connected) load();
    else socket.connect();

    return () => {
      socket.off('connect', load);
      socket.off('dm:message', onMessage);
      socket.off('dm:read', onRead);
    };
  }, [me.id]);

  const setActive = useCallback((userId: string | null) => {
    active.current = userId;
  }, []);

  const markRead = useCallback((userId: string) => {
    getSocket().emit('dm:read', { withUserId: userId });
    setContacts((prev) => withUnread(prev, userId, () => 0));
    setLatest((prev) => (prev?.from.id === userId ? null : prev));
  }, []);

  const dismissLatest = useCallback(() => setLatest(null), []);

  const value = useMemo(
    () => ({
      contacts,
      unreadTotal: contacts?.reduce((sum, c) => sum + c.unread, 0) ?? 0,
      latest,
      dismissLatest,
      setActive,
      markRead,
    }),
    [contacts, latest, dismissLatest, setActive, markRead],
  );
  return <DirectMessagesContext value={value}>{children}</DirectMessagesContext>;
}

export function useDirectMessages(): DirectMessagesState {
  const value = useContext(DirectMessagesContext);
  if (!value) throw new Error('useDirectMessages doit être utilisé dans <DirectMessagesProvider>');
  return value;
}
