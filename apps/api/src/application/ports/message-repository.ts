import type { Message } from '../../domain/chat/message.js';

export interface MessageRepository {
  save(message: Message): Promise<void>;
  listRecent(roomId: string, limit: number): Promise<Message[]>;
  listSince(roomId: string, since: Date, limit: number): Promise<Message[]>;
  countByRoomSince(since: Date): Promise<Map<string, number>>;
}
