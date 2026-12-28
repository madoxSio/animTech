import type { MessageRepository, StoredImage } from '../application/ports/message-repository.js';
import type { Message } from '../domain/chat/message.js';

export class InMemoryMessageRepository implements MessageRepository {
  readonly images = new Map<string, Uint8Array>();

  constructor(public messages: Message[] = []) {}

  private inRoom(roomId: string) {
    return this.messages
      .filter((m) => m.roomId === roomId)
      .sort((a, b) => a.sentAt.getTime() - b.sentAt.getTime());
  }

  async save(message: Message) {
    this.messages.push(message);
  }

  async saveWithImage(message: Message, bytes: Uint8Array) {
    this.messages.push(message);
    this.images.set(message.id, bytes);
  }

  async findImage(messageId: string): Promise<StoredImage | null> {
    const message = this.messages.find((m) => m.id === messageId);
    const bytes = this.images.get(messageId);
    if (!message?.image || !bytes) return null;
    return { roomId: message.roomId, mime: message.image.mime, bytes };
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
