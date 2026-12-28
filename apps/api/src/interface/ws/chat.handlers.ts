import type { JoinRoom } from '../../application/use-cases/join-room.js';
import type { LeaveRoom } from '../../application/use-cases/leave-room.js';
import type { SendMessage } from '../../application/use-cases/send-message.js';
import { isUuid } from '../validation.js';
import { toChatMessage, toRoomMember } from './presenters.js';
import type { AppServer, AppSocket } from './socket-server.js';

export interface ChatDeps {
  joinRoom: JoinRoom;
  leaveRoom: LeaveRoom;
  sendMessage: SendMessage;
  onError: (error: unknown) => void;
}

type FailAck = (res: { ok: false; error: string }) => void;

export function registerChatHandlers(io: AppServer, deps: ChatDeps): void {
  io.on('connection', (socket: AppSocket) => {
    const { user } = socket.data;

    let queue = Promise.resolve();
    const guard = (task: () => Promise<void>, ack?: FailAck) => {
      queue = queue.then(task).catch((error: unknown) => {
        deps.onError(error);
        ack?.({ ok: false, error: 'INTERNAL_ERROR' });
      });
    };

    const leave = async (roomId: string) => {
      const members = await deps.leaveRoom.execute(user, roomId);
      io.to(roomId).emit('room:presence', { roomId, members: members.map(toRoomMember) });
    };

    socket.on('room:join', ({ roomId }, ack) =>
      guard(async () => {
        if (!isUuid(roomId)) return ack({ ok: false, error: 'ROOM_NOT_FOUND' });
        if (socket.rooms.has(roomId)) {
          await socket.leave(roomId);
          await leave(roomId);
        }
        const result = await deps.joinRoom.execute(user, roomId);
        if (!result.ok) return ack({ ok: false, error: result.error });

        await socket.join(roomId);
        const { history, members, authors } = result.value;
        const authorsById = new Map(authors.map((a) => [a.id, a]));
        const memberDtos = members.map(toRoomMember);

        ack({
          ok: true,
          data: {
            roomId,
            history: history.map((m) => toChatMessage(m, authorsById.get(m.authorId))),
            members: memberDtos,
          },
        });
        socket.to(roomId).emit('room:presence', { roomId, members: memberDtos });
      }, ack),
    );

    socket.on('room:leave', ({ roomId }) =>
      guard(async () => {
        if (!socket.rooms.has(roomId)) return;
        await socket.leave(roomId);
        await leave(roomId);
      }),
    );

    socket.on('room:message', ({ roomId, content }, ack) =>
      guard(async () => {
        if (typeof content !== 'string') return ack({ ok: false, error: 'INVALID_PAYLOAD' });
        if (!socket.rooms.has(roomId)) return ack({ ok: false, error: 'NOT_IN_ROOM' });
        const result = await deps.sendMessage.execute(user, roomId, content);
        if (!result.ok) return ack({ ok: false, error: result.error });

        const message = toChatMessage(result.value, user);
        ack({ ok: true, data: message });
        socket.to(roomId).emit('room:message', message);
      }, ack),
    );

    socket.on('disconnecting', () => {
      for (const roomId of socket.rooms) {
        if (roomId !== socket.id) guard(() => leave(roomId));
      }
    });
  });
}
