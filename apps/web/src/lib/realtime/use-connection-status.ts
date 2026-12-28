'use client';

import { useSyncExternalStore } from 'react';
import { type ConnectionStatus, connectionStatus, getSocket } from './socket';

function subscribe(onChange: () => void) {
  const socket = getSocket();
  socket.on('connect', onChange);
  socket.on('disconnect', onChange);
  return () => {
    socket.off('connect', onChange);
    socket.off('disconnect', onChange);
  };
}

export function useConnectionStatus(): ConnectionStatus {
  return useSyncExternalStore(subscribe, connectionStatus, () => 'connecting');
}
