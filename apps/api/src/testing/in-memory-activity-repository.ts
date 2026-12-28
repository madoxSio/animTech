import type { ActivityRepository } from '../application/ports/activity-repository.js';
import type { Activity } from '../domain/activity/activity.js';
import type { TimeSlot } from '../domain/shared/time-slot.js';

export class InMemoryActivityRepository implements ActivityRepository {
  readonly saved: Activity[] = [];
  readonly locks: string[][] = [];

  constructor(private readonly activities: Activity[]) {}

  async findById(id: string) {
    return this.activities.find((a) => a.id === id) ?? null;
  }

  async list() {
    return [...this.activities];
  }

  async scheduleOfChild(childId: string): Promise<TimeSlot[]> {
    return this.activities.filter((a) => a.enrollments.some((e) => e.childId === childId)).map((a) => a.slot);
  }

  async save(activity: Activity) {
    this.saved.push(activity);
  }

  async withLock<T>(keys: readonly string[], work: (repo: ActivityRepository) => Promise<T>): Promise<T> {
    this.locks.push([...keys]);
    return work(this);
  }
}
