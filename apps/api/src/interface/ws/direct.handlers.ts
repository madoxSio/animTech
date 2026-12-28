import type { DirectMessage as DirectMessageDto } from '@animtech/shared';
import type { GetConversation } from '../../application/use-cases/get-conversation.js';
import type { ListContacts } from '../../application/use-cases/list-contacts.js';
import type { MarkConversationRead } from '../../application/use-cases/mark-conversation-read.js';
import type { SendDirectMessage } from '../../application/use-cases/send-direct-message.js';
import type { DirectMessage } from '../../domain/direct/direct-message.js';
import type { User } from '../../domain/user/user.js';
import { isUuid } from '../validation.js';
import type { Guard } from './guard.js';
import { toRoomMember } from './presenters.js';
import type { AppSocket } from './socket-server.js';

export const userRoom = (userId: string) => `user:${userId}`;

const toDto = (m: DirectMessage, from: User): DirectMessageDto => ({
  id: m.id,
  from: toRoomMember(from),
  toId: m.toId,
  content: m.content,
  sentAt: m.sentAt.toISOString(),
});

export interface DirectDeps {
  listContacts: ListContacts;
  getConversation: GetConversation;
  sendDirectMessage: SendDirectMessage;
  markConversationRead: MarkConversationRead;
}

export function registerDirectHandlers(socket: AppSocket, guard: Guard, deps: DirectDeps): void {
  const { user } = socket.data;
  void socket.join(userRoom(user.id));

  socket.on('dm:contacts', (ack) =>
    guard(async () => {
      const contacts = await deps.listContacts.execute(user);
      ack({
        ok: true,
        data: contacts.map(({ user: u, unread }) => ({ ...toRoomMember(u), role: u.role, unread })),
      });
    }, ack),
  );

  socket.on('dm:history', ({ withUserId }, ack) =>
    guard(async () => {
      if (!isUuid(withUserId)) return ack({ ok: false, error: 'USER_NOT_FOUND' });
      const result = await deps.getConversation.execute(user, withUserId);
      if (!result.ok) return ack({ ok: false, error: result.error });

      const { contact, messages } = result.value;
      ack({
        ok: true,
        data: {
          contact: toRoomMember(contact),
          messages: messages.map((m) => toDto(m, m.fromId === user.id ? user : contact)),
        },
      });
    }, ack),
  );

  socket.on('dm:send', ({ toUserId, content }, ack) =>
    guard(async () => {
      if (typeof content !== 'string' || !isUuid(toUserId))
        return ack({ ok: false, error: 'INVALID_PAYLOAD' });
      const result = await deps.sendDirectMessage.execute(user, toUserId, content);
      if (!result.ok) return ack({ ok: false, error: result.error });

      const message = toDto(result.value, user);
      ack({ ok: true, data: message });
      socket.to(userRoom(toUserId)).to(userRoom(user.id)).emit('dm:message', message);
    }, ack),
  );

  socket.on('dm:read', ({ withUserId }) =>
    guard(async () => {
      if (!isUuid(withUserId)) return;
      await deps.markConversationRead.execute(user, withUserId);
      socket.to(userRoom(user.id)).emit('dm:read', { withUserId });
    }),
  );
}
