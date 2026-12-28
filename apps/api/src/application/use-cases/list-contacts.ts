import type { User } from '../../domain/user/user.js';
import type { DirectMessageRepository } from '../ports/direct-message-repository.js';
import type { UserRepository } from '../ports/user-repository.js';

export interface Contact {
  user: User;
  unread: number;
}

export class ListContacts {
  constructor(
    private readonly users: UserRepository,
    private readonly messages: DirectMessageRepository,
  ) {}

  async execute(user: User): Promise<Contact[]> {
    const [everyone, unread] = await Promise.all([this.users.listAll(), this.messages.unreadCounts(user.id)]);
    return everyone.filter((u) => u.id !== user.id).map((u) => ({ user: u, unread: unread.get(u.id) ?? 0 }));
  }
}
