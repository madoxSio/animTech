import type { Redis } from 'ioredis';
import type { PresenceStore } from '../../application/ports/presence-store.js';

const key = (roomId: string) => `presence:room:${roomId}`;

export class RedisPresenceStore implements PresenceStore {
  constructor(private readonly redis: Redis) {}

  async join(roomId: string, userId: string): Promise<void> {
    await this.redis.hincrby(key(roomId), userId, 1);
  }

  async leave(roomId: string, userId: string): Promise<void> {
    const remaining = await this.redis.hincrby(key(roomId), userId, -1);
    if (remaining <= 0) await this.redis.hdel(key(roomId), userId);
  }

  async members(roomId: string): Promise<string[]> {
    return this.redis.hkeys(key(roomId));
  }
}

export async function clearPresence(redis: Redis): Promise<void> {
  const keys = await redis.keys('presence:room:*');
  if (keys.length > 0) await redis.del(...keys);
}
