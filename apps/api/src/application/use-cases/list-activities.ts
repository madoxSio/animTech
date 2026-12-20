import type { Activity } from '../../domain/activity/activity.js';
import type { ActivityRepository } from '../ports/activity-repository.js';

export class ListActivities {
  constructor(private readonly activities: ActivityRepository) {}

  execute(): Promise<Activity[]> {
    return this.activities.list();
  }
}
