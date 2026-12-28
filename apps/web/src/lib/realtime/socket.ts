'use client';

import type { ClientToServerEvents, ServerToClientEvents } from '@animtech/shared';
import { type Socket, io } from 'socket.io-client';

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: AppSocket | null = null;

export function getSocket(): AppSocket {
  socket ??= io(process.env.NEXT_PUBLIC_SOCKET_URL ?? '', {
    path: '/api/socket.io',
    transports: ['websocket'],
    autoConnect: false,
    withCredentials: true,
  });
  return socket;
}

export function closeSocket(): void {
  socket?.disconnect();
  socket = null;
}
