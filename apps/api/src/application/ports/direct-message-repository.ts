import type { DirectMessage } from '../../domain/direct/direct-message.js';

export interface DirectMessageRepository {
  save(message: DirectMessage): Promise<void>;
  conversation(userId: string, otherId: string, limit: number): Promise<DirectMessage[]>;
  markRead(readerId: string, otherId: string, at: Date): Promise<void>;
  unreadCounts(userId: string): Promise<Map<string, number>>;
}
