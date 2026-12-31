import type { MessageRepository } from '../application/ports/message-repository.js';
import type { Message } from '../domain/chat/message.js';

export class InMemoryMessageRepository implements MessageRepository {
  constructor(public messages: Message[] = []) {}

  private inRoom(roomId: string) {
    return this.messages
      .filter((m) => m.roomId === roomId)
      .sort((a, b) => a.sentAt.getTime() - b.sentAt.getTime());
  }

  async save(message: Message) {
    this.messages.push(message);
  }

  async findById(messageId: string) {
    return this.messages.find((m) => m.id === messageId) ?? null;
  }

  async listRecent(roomId: string, limit: number) {
    return this.inRoom(roomId).slice(-limit);
  }

  async listSince(roomId: string, since: Date, limit: number) {
    return this.inRoom(roomId)
      .filter((m) => m.sentAt >= since)
      .slice(0, limit);
  }

  async countByRoomSince(since: Date) {
    const counts = new Map<string, number>();
    for (const m of this.messages) {
      if (m.sentAt >= since) counts.set(m.roomId, (counts.get(m.roomId) ?? 0) + 1);
    }
    return counts;
  }
}
