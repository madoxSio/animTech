import type { User } from '../../domain/user/user.js';
import type { EventBus } from '../ports/event-bus.js';
import type { PresenceStore } from '../ports/presence-store.js';

export class TrackConnection {
  constructor(
    private readonly presence: PresenceStore,
    private readonly bus: EventBus,
  ) {}

  async connect(user: User): Promise<void> {
    await this.presence.connect(user.id);
    await this.bus.publish({ type: 'dashboard.stale' });
  }

  async disconnect(user: User): Promise<void> {
    await this.presence.disconnect(user.id);
    await this.bus.publish({ type: 'dashboard.stale' });
  }
}
