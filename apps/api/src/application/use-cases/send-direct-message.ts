import {
  type DirectMessage,
  type DirectMessageError,
  createDirectMessage,
} from '../../domain/direct/direct-message.js';
import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { Clock } from '../ports/clock.js';
import type { DirectMessageRepository } from '../ports/direct-message-repository.js';
import type { IdGenerator } from '../ports/id-generator.js';
import type { UserRepository } from '../ports/user-repository.js';

export class SendDirectMessage {
  constructor(
    private readonly users: UserRepository,
    private readonly messages: DirectMessageRepository,
    private readonly newId: IdGenerator,
    private readonly now: Clock,
  ) {}

  async execute(
    from: User,
    toId: string,
    content: string,
  ): Promise<Result<DirectMessage, DirectMessageError | 'USER_NOT_FOUND'>> {
    const recipient = await this.users.findById(toId);
    if (!recipient) return fail('USER_NOT_FOUND');

    const result = createDirectMessage({
      id: this.newId(),
      fromId: from.id,
      toId: recipient.id,
      content,
      sentAt: this.now(),
    });
    if (!result.ok) return result;

    await this.messages.save(result.value);
    return ok(result.value);
  }
}
