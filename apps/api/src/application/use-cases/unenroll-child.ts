import type { UnenrollmentRefusal } from '../../domain/activity/activity.js';
import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityRepository } from '../ports/activity-repository.js';
import type { PresenceStore } from '../ports/presence-store.js';
import type { EnrollmentChange } from './enroll-child.js';

export type UnenrollChildError = UnenrollmentRefusal | 'ACTIVITY_NOT_FOUND' | 'NOT_IN_ROOM';

export class UnenrollChild {
  constructor(
    private readonly activities: ActivityRepository,
    private readonly presence: PresenceStore,
  ) {}

  async execute(
    user: User,
    activityId: string,
    childId: string,
  ): Promise<Result<EnrollmentChange, UnenrollChildError>> {
    const members = await this.presence.members(activityId);
    if (!members.includes(user.id)) return fail('NOT_IN_ROOM');

    return this.activities.withLock([activityId], async (repo) => {
      const activity = await repo.findById(activityId);
      if (!activity) return fail('ACTIVITY_NOT_FOUND');

      const result = activity.unenroll(childId);
      if (!result.ok) return result;

      await repo.save(activity);
      return ok({ activity, enrollment: result.value });
    });
  }
}
