import type { KickFromRoom } from '../../application/use-cases/kick-from-room.js';
import type { UnbanFromRoom } from '../../application/use-cases/unban-from-room.js';
import { isUuid } from '../validation.js';
import type { Guard } from './guard.js';
import { toRoomMember } from './presenters.js';
import type { AppServer, AppSocket } from './socket-server.js';

export interface ModerationDeps {
  kickFromRoom: KickFromRoom;
  unbanFromRoom: UnbanFromRoom;
}

export function registerModerationHandlers(
  io: AppServer,
  socket: AppSocket,
  guard: Guard,
  deps: ModerationDeps,
): void {
  const { user } = socket.data;

  socket.on('moderation:kick', ({ roomId, userId, reason }, ack) =>
    guard(async () => {
      if (!isUuid(roomId) || !isUuid(userId)) return ack({ ok: false, error: 'INVALID_PAYLOAD' });
      if (reason !== undefined && typeof reason !== 'string')
        return ack({ ok: false, error: 'INVALID_PAYLOAD' });
      if (!socket.rooms.has(roomId)) return ack({ ok: false, error: 'NOT_IN_ROOM' });

      const result = await deps.kickFromRoom.execute(user, roomId, userId, reason);
      if (!result.ok) return ack({ ok: false, error: result.error });
      const { ban, members, banned } = result.value;

      const sockets = await io.in(roomId).fetchSockets();
      for (const target of sockets) {
        if (target.data.user.id !== userId) continue;
        target.emit('room:kicked', { roomId, by: toRoomMember(user), reason: ban.reason });
        target.leave(roomId);
      }

      ack({ ok: true, data: { banned: banned.map(toRoomMember) } });
      io.to(roomId).emit('room:presence', { roomId, members: members.map(toRoomMember) });
    }, ack),
  );

  socket.on('moderation:unban', ({ roomId, userId }, ack) =>
    guard(async () => {
      if (!isUuid(roomId) || !isUuid(userId)) return ack({ ok: false, error: 'INVALID_PAYLOAD' });
      const result = await deps.unbanFromRoom.execute(user, roomId, userId);
      if (!result.ok) return ack({ ok: false, error: result.error });
      ack({ ok: true, data: { banned: result.value.map(toRoomMember) } });
    }, ack),
  );
}
