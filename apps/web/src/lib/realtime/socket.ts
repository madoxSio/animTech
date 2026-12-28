'use client';

import type { ClientToServerEvents, ServerToClientEvents } from '@animtech/shared';
import { type Socket, io } from 'socket.io-client';

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export type ConnectionStatus = 'connecting' | 'online' | 'offline';

let socket: AppSocket | null = null;
let everConnected = false;

export function getSocket(): AppSocket {
  if (!socket) {
    socket = io(process.env.NEXT_PUBLIC_SOCKET_URL ?? '', {
      path: '/api/socket.io',
      transports: ['websocket'],
      autoConnect: false,
      withCredentials: true,
    });
    socket.on('connect', () => {
      everConnected = true;
    });
    window.addEventListener('offline', () => socket?.io.engine?.close());
  }
  return socket;
}

export function connectionStatus(): ConnectionStatus {
  if (socket?.connected) return 'online';
  return everConnected ? 'offline' : 'connecting';
}

export function closeSocket(): void {
  socket?.disconnect();
  socket = null;
  everConnected = false;
}
