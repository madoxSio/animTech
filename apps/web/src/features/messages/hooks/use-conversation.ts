'use client';

import type { DirectMessage, RoomMember } from '@animtech/shared';
import { useCallback, useEffect, useState } from 'react';
import { useUser } from '@/features/auth/context/user-context';
import { ACK_TIMEOUT_MS, settle } from '@/lib/realtime/emit';
import { appendUnique, mergeById } from '@/lib/realtime/merge';
import { getSocket } from '@/lib/realtime/socket';
import { useDirectMessages } from '../context/direct-messages-context';

export function useConversation(withUserId: string) {
  const me = useUser();
  const { setActive, markRead } = useDirectMessages();
  const [contact, setContact] = useState<RoomMember | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const socket = getSocket();
    setActive(withUserId);

    const load = () =>
      socket.emit('dm:history', { withUserId }, (res) => {
        if (!res.ok) return setError(res.error);
        setError(null);
        setContact(res.data.contact);
        setMessages((prev) => mergeById(prev, res.data.messages));
        markRead(withUserId);
      });

    const onMessage = (message: DirectMessage) => {
      const partner = message.from.id === me.id ? message.toId : message.from.id;
      if (partner !== withUserId) return;
      setMessages((prev) => appendUnique(prev, message));
      if (message.from.id !== me.id) markRead(withUserId);
    };

    socket.on('connect', load);
    socket.on('dm:message', onMessage);
    if (socket.connected) load();
    else socket.connect();

    return () => {
      setActive(null);
      socket.off('connect', load);
      socket.off('dm:message', onMessage);
    };
  }, [withUserId, me.id, setActive, markRead]);

  const send = useCallback(
    async (content: string) => {
      const message = await new Promise<DirectMessage>((resolve, reject) =>
        getSocket()
          .timeout(ACK_TIMEOUT_MS)
          .emit('dm:send', { toUserId: withUserId, content }, settle(resolve, reject)),
      );
      setMessages((prev) => appendUnique(prev, message));
    },
    [withUserId],
  );

  return { contact, messages, error, send };
}
