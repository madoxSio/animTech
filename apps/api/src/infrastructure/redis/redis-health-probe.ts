import type { Redis } from 'ioredis';
import type { HealthProbe } from '../../application/ports/health-probe.js';

export class RedisHealthProbe implements HealthProbe {
  readonly name = 'redis';
  constructor(private readonly redis: Redis) {}

  async check(): Promise<void> {
    await this.redis.ping();
  }
}
