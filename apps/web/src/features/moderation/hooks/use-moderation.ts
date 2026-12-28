'use client';

import type { RoomMember } from '@animtech/shared';
import { useCallback, useState } from 'react';
import { ACK_TIMEOUT_MS, settle } from '@/lib/realtime/emit';
import { getSocket } from '@/lib/realtime/socket';

export function useModeration(roomId: string) {
  const [banned, setBanned] = useState<RoomMember[]>([]);

  const kick = useCallback(
    async (userId: string, reason: string) => {
      const res = await new Promise<{ banned: RoomMember[] }>((resolve, reject) =>
        getSocket()
          .timeout(ACK_TIMEOUT_MS)
          .emit('moderation:kick', { roomId, userId, reason }, settle(resolve, reject)),
      );
      setBanned(res.banned);
    },
    [roomId],
  );

  const unban = useCallback(
    async (userId: string) => {
      const res = await new Promise<{ banned: RoomMember[] }>((resolve, reject) =>
        getSocket()
          .timeout(ACK_TIMEOUT_MS)
          .emit('moderation:unban', { roomId, userId }, settle(resolve, reject)),
      );
      setBanned(res.banned);
    },
    [roomId],
  );

  return { banned, sync: setBanned, kick, unban };
}
