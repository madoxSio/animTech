import type { DirectMessage } from '../../domain/direct/direct-message.js';
import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { DirectMessageRepository } from '../ports/direct-message-repository.js';
import type { UserRepository } from '../ports/user-repository.js';

export const CONVERSATION_SIZE = 100;

export class GetConversation {
  constructor(
    private readonly users: UserRepository,
    private readonly messages: DirectMessageRepository,
  ) {}

  async execute(
    user: User,
    otherId: string,
  ): Promise<Result<{ contact: User; messages: DirectMessage[] }, 'USER_NOT_FOUND' | 'CANNOT_MESSAGE_SELF'>> {
    if (otherId === user.id) return fail('CANNOT_MESSAGE_SELF');
    const contact = await this.users.findById(otherId);
    if (!contact) return fail('USER_NOT_FOUND');
    const messages = await this.messages.conversation(user.id, otherId, CONVERSATION_SIZE);
    return ok({ contact, messages });
  }
}
