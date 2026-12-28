import type { Activity } from '../../domain/activity/activity.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityRepository } from '../ports/activity-repository.js';
import type { Clock } from '../ports/clock.js';
import type { MessageRepository } from '../ports/message-repository.js';
import type { PresenceStore } from '../ports/presence-store.js';
import type { UserRepository } from '../ports/user-repository.js';

export interface DashboardRow {
  activity: Activity;
  present: number;
  messagesToday: number;
}

export interface Dashboard {
  generatedAt: Date;
  online: User[];
  rows: DashboardRow[];
}

export class GetDashboard {
  constructor(
    private readonly activities: ActivityRepository,
    private readonly presence: PresenceStore,
    private readonly messages: MessageRepository,
    private readonly users: UserRepository,
    private readonly now: Clock,
  ) {}

  async execute(): Promise<Dashboard> {
    const now = this.now();
    const startOfDay = new Date(now);
    startOfDay.setUTCHours(0, 0, 0, 0);

    const activities = await this.activities.list();
    const [present, messages, onlineIds] = await Promise.all([
      this.presence.memberCounts(activities.map((a) => a.id)),
      this.messages.countByRoomSince(startOfDay),
      this.presence.online(),
    ]);

    return {
      generatedAt: now,
      online: await this.users.findByIds(onlineIds),
      rows: activities.map((activity) => ({
        activity,
        present: present.get(activity.id) ?? 0,
        messagesToday: messages.get(activity.id) ?? 0,
      })),
    };
  }
}
