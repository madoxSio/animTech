import type { DirectMessageRepository } from '../application/ports/direct-message-repository.js';
import type { DirectMessage } from '../domain/direct/direct-message.js';

type Stored = DirectMessage & { readAt: Date | null };

export class InMemoryDirectMessageRepository implements DirectMessageRepository {
  messages: Stored[] = [];

  async save(message: DirectMessage) {
    this.messages.push({ ...message, readAt: null });
  }

  async conversation(userId: string, otherId: string, limit: number) {
    return this.messages
      .filter(
        (m) => (m.fromId === userId && m.toId === otherId) || (m.fromId === otherId && m.toId === userId),
      )
      .sort((a, b) => a.sentAt.getTime() - b.sentAt.getTime())
      .slice(-limit)
      .map((m) => ({ id: m.id, fromId: m.fromId, toId: m.toId, content: m.content, sentAt: m.sentAt }));
  }

  async markRead(readerId: string, otherId: string, at: Date) {
    for (const m of this.messages) {
      if (m.toId === readerId && m.fromId === otherId && !m.readAt) m.readAt = at;
    }
  }

  async unreadCounts(userId: string) {
    const counts = new Map<string, number>();
    for (const m of this.messages) {
      if (m.toId === userId && !m.readAt) counts.set(m.fromId, (counts.get(m.fromId) ?? 0) + 1);
    }
    return counts;
  }
}
