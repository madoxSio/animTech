export interface PresenceStore {
  join(roomId: string, userId: string): Promise<void>;
  leave(roomId: string, userId: string): Promise<void>;
  removeAll(roomId: string, userId: string): Promise<void>;
  members(roomId: string): Promise<string[]>;
  memberCounts(roomIds: readonly string[]): Promise<Map<string, number>>;
  connect(userId: string): Promise<void>;
  disconnect(userId: string): Promise<void>;
  online(): Promise<string[]>;
}
