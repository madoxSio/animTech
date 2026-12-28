import type { Activity } from '../../domain/activity/activity.js';
import type { TimeSlot } from '../../domain/shared/time-slot.js';

export interface ActivityRepository {
  findById(id: string): Promise<Activity | null>;
  list(): Promise<Activity[]>;
  scheduleOfChild(childId: string): Promise<TimeSlot[]>;
  save(activity: Activity): Promise<void>;
  withLock<T>(keys: readonly string[], work: (repo: ActivityRepository) => Promise<T>): Promise<T>;
}
