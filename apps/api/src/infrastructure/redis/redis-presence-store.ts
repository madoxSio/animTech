import type { Redis } from 'ioredis';
import type { PresenceStore } from '../../application/ports/presence-store.js';

const roomKey = (roomId: string) => `presence:room:${roomId}`;
const ONLINE_KEY = 'presence:online';

async function decrement(redis: Redis, key: string, userId: string): Promise<void> {
  const remaining = await redis.hincrby(key, userId, -1);
  if (remaining <= 0) await redis.hdel(key, userId);
}

export class RedisPresenceStore implements PresenceStore {
  constructor(private readonly redis: Redis) {}

  async join(roomId: string, userId: string): Promise<void> {
    await this.redis.hincrby(roomKey(roomId), userId, 1);
  }

  async leave(roomId: string, userId: string): Promise<void> {
    await decrement(this.redis, roomKey(roomId), userId);
  }

  async removeAll(roomId: string, userId: string): Promise<void> {
    await this.redis.hdel(roomKey(roomId), userId);
  }

  async members(roomId: string): Promise<string[]> {
    return this.redis.hkeys(roomKey(roomId));
  }

  async memberCounts(roomIds: readonly string[]): Promise<Map<string, number>> {
    const pipeline = this.redis.pipeline();
    for (const id of roomIds) pipeline.hlen(roomKey(id));
    const results = (await pipeline.exec()) ?? [];
    return new Map(roomIds.map((id, i) => [id, Number(results[i]?.[1] ?? 0)]));
  }

  async connect(userId: string): Promise<void> {
    await this.redis.hincrby(ONLINE_KEY, userId, 1);
  }

  async disconnect(userId: string): Promise<void> {
    await decrement(this.redis, ONLINE_KEY, userId);
  }

  async online(): Promise<string[]> {
    return this.redis.hkeys(ONLINE_KEY);
  }
}

export async function clearPresence(redis: Redis): Promise<void> {
  const keys = await redis.keys('presence:*');
  if (keys.length > 0) await redis.del(...keys);
}
