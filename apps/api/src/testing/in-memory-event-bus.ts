import type { AppEvent, EventBus } from '../application/ports/event-bus.js';

export class InMemoryEventBus implements EventBus {
  readonly published: AppEvent[] = [];
  private readonly handlers = new Set<(event: AppEvent) => void>();

  async publish(event: AppEvent) {
    this.published.push(event);
    for (const handler of this.handlers) handler(event);
  }

  subscribe(handler: (event: AppEvent) => void) {
    this.handlers.add(handler);
    return () => {
      this.handlers.delete(handler);
    };
  }
}
