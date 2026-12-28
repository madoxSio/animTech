import type { PresenceStore } from '../application/ports/presence-store.js';

export class InMemoryPresenceStore implements PresenceStore {
  private readonly rooms = new Map<string, Set<string>>();
  private readonly connected = new Set<string>();

  constructor(initial: Record<string, string[]> = {}) {
    for (const [roomId, ids] of Object.entries(initial)) this.rooms.set(roomId, new Set(ids));
  }

  async join(roomId: string, userId: string) {
    this.rooms.set(roomId, (this.rooms.get(roomId) ?? new Set()).add(userId));
  }

  async leave(roomId: string, userId: string) {
    this.rooms.get(roomId)?.delete(userId);
  }

  async removeAll(roomId: string, userId: string) {
    this.rooms.get(roomId)?.delete(userId);
  }

  async members(roomId: string) {
    return [...(this.rooms.get(roomId) ?? [])];
  }

  async memberCounts(roomIds: readonly string[]) {
    return new Map(roomIds.map((id) => [id, this.rooms.get(id)?.size ?? 0]));
  }

  async connect(userId: string) {
    this.connected.add(userId);
  }

  async disconnect(userId: string) {
    this.connected.delete(userId);
  }

  async online() {
    return [...this.connected];
  }
}
