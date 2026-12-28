import type { Redis } from 'ioredis';
import type { AppEvent, EventBus } from '../../application/ports/event-bus.js';

const CHANNEL = 'animtech:events';
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

const reviveDates = (_key: string, value: unknown) =>
  typeof value === 'string' && ISO_DATE.test(value) ? new Date(value) : value;

export class RedisEventBus implements EventBus {
  private readonly handlers = new Set<(event: AppEvent) => void>();

  private constructor(
    private readonly publisher: Redis,
    private readonly subscriber: Redis,
  ) {}

  static async connect(redis: Redis, onError: (error: unknown) => void): Promise<RedisEventBus> {
    const subscriber = redis.duplicate();
    const bus = new RedisEventBus(redis, subscriber);
    subscriber.on('message', (_channel: string, raw: string) => {
      try {
        const event = JSON.parse(raw, reviveDates) as AppEvent;
        for (const handler of bus.handlers) handler(event);
      } catch (error) {
        onError(error);
      }
    });
    await subscriber.subscribe(CHANNEL);
    return bus;
  }

  async publish(event: AppEvent): Promise<void> {
    await this.publisher.publish(CHANNEL, JSON.stringify(event));
  }

  subscribe(handler: (event: AppEvent) => void): () => void {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }

  async close(): Promise<void> {
    await this.subscriber.quit();
  }
}
