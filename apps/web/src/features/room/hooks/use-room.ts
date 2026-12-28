'use client';

import type { ChatMessage, RoomKicked, RoomMember, RoomSnapshot } from '@animtech/shared';
import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { ACK_TIMEOUT_MS, settle } from '@/lib/realtime/emit';
import { getSocket } from '@/lib/realtime/socket';

const UPLOAD_TIMEOUT_MS = 15_000;

const appendUnique = (list: ChatMessage[], message: ChatMessage) =>
  list.some((m) => m.id === message.id) ? list : [...list, message];

const merge = (current: ChatMessage[], history: ChatMessage[]) =>
  [...history.reduce(appendUnique, current)].sort((a, b) => a.sentAt.localeCompare(b.sentAt));

export interface Recovery {
  count: number;
  at: number;
}

export function useRoom(roomId: string, onJoined?: (snapshot: RoomSnapshot) => void) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [kicked, setKicked] = useState<RoomKicked | null>(null);
  const [recovered, setRecovered] = useState<Recovery | null>(null);
  const received = useRef<ChatMessage[]>([]);

  useEffect(() => {
    received.current = messages;
  }, [messages]);

  const joined = useEffectEvent((snapshot: RoomSnapshot) => onJoined?.(snapshot));

  useEffect(() => {
    const socket = getSocket();
    const join = () => {
      const since = received.current.at(-1)?.sentAt;
      socket.emit('room:join', since ? { roomId, since } : { roomId }, (res) => {
        if (!res.ok) return setError(res.error);
        setError(null);
        if (since) {
          const known = new Set(received.current.map((m) => m.id));
          const count = res.data.history.filter((m) => !known.has(m.id)).length;
          setRecovered({ count, at: Date.now() });
        }
        setMessages((prev) => merge(prev, res.data.history));
        setMembers(res.data.members);
        joined(res.data);
      });
    };

    const onMessage = (message: ChatMessage) => {
      if (message.roomId === roomId) setMessages((prev) => appendUnique(prev, message));
    };
    const onPresence = (payload: { roomId: string; members: RoomMember[] }) => {
      if (payload.roomId === roomId) setMembers(payload.members);
    };

    const onKicked = (payload: RoomKicked) => {
      if (payload.roomId !== roomId) return;
      setKicked(payload);
      setMembers([]);
    };

    socket.on('room:message', onMessage);
    socket.on('room:presence', onPresence);
    socket.on('room:kicked', onKicked);
    socket.on('connect', join);
    if (socket.connected) join();
    else socket.connect();

    return () => {
      socket.emit('room:leave', { roomId });
      socket.off('room:message', onMessage);
      socket.off('room:presence', onPresence);
      socket.off('room:kicked', onKicked);
      socket.off('connect', join);
    };
  }, [roomId]);

  const send = useCallback(
    async (content: string) => {
      const message = await new Promise<ChatMessage>((resolve, reject) =>
        getSocket()
          .timeout(ACK_TIMEOUT_MS)
          .emit('room:message', { roomId, content }, settle(resolve, reject)),
      );
      setMessages((prev) => appendUnique(prev, message));
    },
    [roomId],
  );

  const sendImage = useCallback(
    async (file: File) => {
      const data = await file.arrayBuffer();
      const message = await new Promise<ChatMessage>((resolve, reject) =>
        getSocket().timeout(UPLOAD_TIMEOUT_MS).emit('room:image', { roomId, data }, settle(resolve, reject)),
      );
      setMessages((prev) => appendUnique(prev, message));
    },
    [roomId],
  );

  return { messages, members, error, kicked, recovered, send, sendImage };
}
