import { type Message, type MessageError, createMessage } from '../../domain/chat/message.js';
import { type Result, fail } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { Clock } from '../ports/clock.js';
import type { IdGenerator } from '../ports/id-generator.js';
import type { MessageRepository } from '../ports/message-repository.js';
import type { PresenceStore } from '../ports/presence-store.js';

export type SendMessageError = MessageError | 'NOT_IN_ROOM';

export class SendMessage {
  constructor(
    private readonly messages: MessageRepository,
    private readonly presence: PresenceStore,
    private readonly newId: IdGenerator,
    private readonly now: Clock,
  ) {}

    async execute(user: User, roomId: string, content: string): Promise<Result<Message, SendMessageError>> {
        const members = await this.presence.members(roomId);
        if(!members.includes(user.id)) return fail('NOT_IN_ROOM')
        
        const result = createMessage({
            id: this.newId(),
            roomId,
            authorId: user.id,
            content,
            sentAt: this.now(),
        });
        
        if(!result.ok) return result;

        await this.messages.save(result.value);
        return result;
    }
} 