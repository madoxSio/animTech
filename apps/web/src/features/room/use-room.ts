'use client';

import type { ChatMessage, RoomMember } from '@animtech/shared';
import { useCallback, useEffect, useState } from 'react';
import { getSocket } from '@/lib/realtime/socket';

export function useRoom(roomId: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const socket = getSocket();
    const join = () =>
      socket.emit('room:join', { roomId }, (res) => {
        if (!res.ok) return setError(res.error);
        setError(null);
        setMessages(res.data.history);
        setMembers(res.data.members);
      });

    const onMessage = (message: ChatMessage) => {
      if (message.roomId === roomId) setMessages((prev) => [...prev, message]);
    };
    const onPresence = (payload: { roomId: string; members: RoomMember[] }) => {
      if (payload.roomId === roomId) setMembers(payload.members);
    };

    socket.on('room:message', onMessage);
    socket.on('room:presence', onPresence);
    socket.on('connect', join);
    if (socket.connected) join();
    else socket.connect();

    return () => {
      socket.emit('room:leave', { roomId });
      socket.off('room:message', onMessage);
      socket.off('room:presence', onPresence);
      socket.off('connect', join);
    };
  }, [roomId]);

  const send = useCallback(
    (content: string) =>
      new Promise<void>((resolve, reject) => {
        getSocket().emit('room:message', { roomId, content }, (res) => {
          if (!res.ok) return reject(new Error(res.error));
          setMessages((prev) => [...prev, res.data]);
          resolve();
        });
      }),
    [roomId],
  );

  return { messages, members, error, send };
}
