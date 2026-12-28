import type { User } from '../../domain/user/user.js';
import type { Clock } from '../ports/clock.js';
import type { DirectMessageRepository } from '../ports/direct-message-repository.js';

export class MarkConversationRead {
  constructor(
    private readonly messages: DirectMessageRepository,
    private readonly now: Clock,
  ) {}

  async execute(user: User, otherId: string): Promise<void> {
    await this.messages.markRead(user.id, otherId, this.now());
  }
}
