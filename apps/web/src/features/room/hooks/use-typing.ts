'use client';

import type { ChatMessage, RoomMember, RoomTyping } from '@animtech/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getSocket } from '@/lib/realtime/socket';

const TYPING_TTL_MS = 4000;
const THROTTLE_MS = 2000;

export function useTyping(roomId: string, currentUserId: string) {
  const [typists, setTypists] = useState<RoomMember[]>([]);
  const lastSentAt = useRef(0);

  useEffect(() => {
    const socket = getSocket();
    const timers = new Map<string, ReturnType<typeof setTimeout>>();

    const remove = (userId: string) => {
      clearTimeout(timers.get(userId));
      timers.delete(userId);
      setTypists((prev) => prev.filter((u) => u.id !== userId));
    };

    const onTyping = ({ roomId: room, user, typing }: RoomTyping) => {
      if (room !== roomId || user.id === currentUserId) return;
      if (!typing) return remove(user.id);
      clearTimeout(timers.get(user.id));
      timers.set(
        user.id,
        setTimeout(() => remove(user.id), TYPING_TTL_MS),
      );
      setTypists((prev) => (prev.some((u) => u.id === user.id) ? prev : [...prev, user]));
    };

    const onMessage = (message: ChatMessage) => {
      if (message.roomId === roomId) remove(message.author.id);
    };

    socket.on('room:typing', onTyping);
    socket.on('room:message', onMessage);
    return () => {
      socket.off('room:typing', onTyping);
      socket.off('room:message', onMessage);
      timers.forEach(clearTimeout);
    };
  }, [roomId, currentUserId]);

  const startTyping = useCallback(() => {
    const now = Date.now();
    if (now - lastSentAt.current < THROTTLE_MS) return;
    lastSentAt.current = now;
    getSocket().emit('room:typing', { roomId, typing: true });
  }, [roomId]);

  const stopTyping = useCallback(() => {
    if (lastSentAt.current === 0) return;
    lastSentAt.current = 0;
    getSocket().emit('room:typing', { roomId, typing: false });
  }, [roomId]);

  return { typists, startTyping, stopTyping };
}
