import type { Ack, ChatMessage } from '@animtech/shared';
import type { JoinRoom } from '../../application/use-cases/join-room.js';
import type { LeaveRoom } from '../../application/use-cases/leave-room.js';
import type { ReportRoomActivity } from '../../application/use-cases/report-room-activity.js';
import type { SendImage } from '../../application/use-cases/send-image.js';
import type { SendMessage } from '../../application/use-cases/send-message.js';
import type { Message } from '../../domain/chat/message.js';
import { isUuid } from '../validation.js';
import type { Guard } from './guard.js';
import { toChatMessage, toRoomMember, toRoster } from './presenters.js';
import type { AppServer, AppSocket } from './socket-server.js';

const parseDate = (value: unknown): Date | undefined => {
  if (typeof value !== 'string') return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

const toBytes = (data: unknown): Uint8Array | null => {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  return null;
};

export interface ChatDeps {
  joinRoom: JoinRoom;
  leaveRoom: LeaveRoom;
  sendMessage: SendMessage;
  sendImage: SendImage;
  reportRoomActivity: ReportRoomActivity;
}

export function registerChatHandlers(io: AppServer, socket: AppSocket, guard: Guard, deps: ChatDeps): void {
  const { user } = socket.data;

  const leave = async (roomId: string) => {
    const members = await deps.leaveRoom.execute(user, roomId);
    io.to(roomId).emit('room:presence', { roomId, members: members.map(toRoomMember) });
    await deps.reportRoomActivity.execute({ kind: 'presence', activityId: roomId });
  };

  socket.on('room:join', ({ roomId, since }, ack) =>
    guard(async () => {
      if (!isUuid(roomId)) return ack({ ok: false, error: 'ROOM_NOT_FOUND' });
      if (socket.rooms.has(roomId)) {
        await socket.leave(roomId);
        await leave(roomId);
      }

      await socket.join(roomId);
      const result = await deps.joinRoom.execute(user, roomId, parseDate(since));
      if (!result.ok) {
        await socket.leave(roomId);
        return ack({ ok: false, error: result.error });
      }

      const { activity, history, members, authors, banned } = result.value;
      const authorsById = new Map(authors.map((a) => [a.id, a]));
      const memberDtos = members.map(toRoomMember);

      ack({
        ok: true,
        data: {
          roomId,
          history: history.map((m) => toChatMessage(m, authorsById.get(m.authorId))),
          members: memberDtos,
          roster: toRoster(activity),
          banned: banned.map(toRoomMember),
        },
      });
      socket.to(roomId).emit('room:presence', { roomId, members: memberDtos });
      await deps.reportRoomActivity.execute({ kind: 'presence', activityId: roomId });
    }, ack),
  );

  socket.on('room:leave', ({ roomId }) =>
    guard(async () => {
      if (!socket.rooms.has(roomId)) return;
      await socket.leave(roomId);
      await leave(roomId);
    }),
  );

  const publish = async (saved: Message, ack: (res: Ack<ChatMessage>) => void) => {
    const message = toChatMessage(saved, user);
    ack({ ok: true, data: message });
    socket.to(saved.roomId).emit('room:message', message);
    await deps.reportRoomActivity.execute({
      kind: 'message',
      activityId: saved.roomId,
      actor: user,
      content: message.content || '📷 Photo',
    });
  };

  socket.on('room:message', ({ roomId, content }, ack) =>
    guard(async () => {
      if (typeof content !== 'string') return ack({ ok: false, error: 'INVALID_PAYLOAD' });
      if (!socket.rooms.has(roomId)) return ack({ ok: false, error: 'NOT_IN_ROOM' });
      const result = await deps.sendMessage.execute(user, roomId, content);
      if (!result.ok) return ack({ ok: false, error: result.error });
      await publish(result.value, ack);
    }, ack),
  );

  socket.on('room:image', ({ roomId, data, caption }, ack) =>
    guard(async () => {
      const bytes = toBytes(data);
      if (!bytes) return ack({ ok: false, error: 'INVALID_PAYLOAD' });
      if (!socket.rooms.has(roomId)) return ack({ ok: false, error: 'NOT_IN_ROOM' });
      const result = await deps.sendImage.execute(
        user,
        roomId,
        bytes,
        typeof caption === 'string' ? caption : '',
      );
      if (!result.ok) return ack({ ok: false, error: result.error });
      await publish(result.value, ack);
    }, ack),
  );

  socket.on('room:typing', ({ roomId, typing }) => {
    if (!socket.rooms.has(roomId)) return;
    socket.volatile
      .to(roomId)
      .emit('room:typing', { roomId, user: toRoomMember(user), typing: typing === true });
  });

  socket.on('disconnecting', () => {
    for (const roomId of socket.rooms) {
      if (isUuid(roomId)) guard(() => leave(roomId));
    }
  });
}
