import type { Activity } from '../../domain/activity/activity.js';
import type { ActivityRepository } from '../ports/activity-repository.js';

export class GetActivity {
  constructor(private readonly activities: ActivityRepository) {}

  execute(id: string): Promise<Activity | null> {
    return this.activities.findById(id);
  }
}
