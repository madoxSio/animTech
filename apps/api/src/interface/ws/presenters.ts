import type { ChatMessage, RoomMember } from '@animtech/shared';
import type { Message } from '../../domain/chat/message.js';
import type { User } from '../../domain/user/user.js';

export const toRoomMember = (u: User): RoomMember => ({ id: u.id, displayName: u.displayName });

export function toChatMessage(m: Message, author: Pick<User, 'id' | 'displayName'> | undefined): ChatMessage {
  return {
    id: m.id,
    roomId: m.roomId,
    author: { id: m.authorId, displayName: author?.displayName ?? 'Ancien membre' },
    content: m.content,
    sentAt: m.sentAt.toISOString(),
  };
}
