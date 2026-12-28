import type { ImageMime } from '../../domain/chat/image.js';
import type { Message } from '../../domain/chat/message.js';

export interface StoredImage {
  roomId: string;
  mime: ImageMime;
  bytes: Uint8Array;
}

export interface MessageRepository {
  save(message: Message): Promise<void>;
  saveWithImage(message: Message, bytes: Uint8Array): Promise<void>;
  findImage(messageId: string): Promise<StoredImage | null>;
  listRecent(roomId: string, limit: number): Promise<Message[]>;
  listSince(roomId: string, since: Date, limit: number): Promise<Message[]>;
  countByRoomSince(since: Date): Promise<Map<string, number>>;
}
