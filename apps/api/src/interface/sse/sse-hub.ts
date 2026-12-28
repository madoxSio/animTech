import type { ServerSentEventName, ServerSentEvents } from '@animtech/shared';
import type { Role, User } from '../../domain/user/user.js';

export interface SseClient {
  readonly user: User;
  send<E extends ServerSentEventName>(event: E, data: ServerSentEvents[E]): void;
}

export class SseHub {
  private readonly clients = new Set<SseClient>();

  add(client: SseClient): void {
    this.clients.add(client);
  }

  remove(client: SseClient): void {
    this.clients.delete(client);
  }

  hasRole(role: Role): boolean {
    return [...this.clients].some((c) => c.user.role === role);
  }

  toAll<E extends ServerSentEventName>(event: E, data: ServerSentEvents[E]): void {
    for (const client of this.clients) client.send(event, data);
  }

  toUser<E extends ServerSentEventName>(userId: string, event: E, data: ServerSentEvents[E]): void {
    for (const client of this.clients) if (client.user.id === userId) client.send(event, data);
  }

  toRole<E extends ServerSentEventName>(role: Role, event: E, data: ServerSentEvents[E]): void {
    for (const client of this.clients) if (client.user.role === role) client.send(event, data);
  }

  get size(): number {
    return this.clients.size;
  }
}
