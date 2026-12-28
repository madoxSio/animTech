import type { Activity, Enrollment, EnrollmentRefusal } from '../../domain/activity/activity.js';
import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityRepository } from '../ports/activity-repository.js';
import type { ChildRepository } from '../ports/child-repository.js';
import type { Clock } from '../ports/clock.js';
import type { PresenceStore } from '../ports/presence-store.js';

export type EnrollChildError = EnrollmentRefusal | 'ACTIVITY_NOT_FOUND' | 'CHILD_NOT_FOUND' | 'NOT_IN_ROOM';

export interface EnrollmentChange {
  activity: Activity;
  enrollment: Enrollment;
}

export class EnrollChild {
  constructor(
    private readonly activities: ActivityRepository,
    private readonly children: ChildRepository,
    private readonly presence: PresenceStore,
    private readonly now: Clock,
  ) {}

  async execute(
    user: User,
    activityId: string,
    childId: string,
  ): Promise<Result<EnrollmentChange, EnrollChildError>> {
    const members = await this.presence.members(activityId);
    if (!members.includes(user.id)) return fail('NOT_IN_ROOM');

    const child = await this.children.findById(childId);
    if (!child) return fail('CHILD_NOT_FOUND');

    return this.activities.withLock([activityId, childId], async (repo) => {
      const activity = await repo.findById(activityId);
      if (!activity) return fail('ACTIVITY_NOT_FOUND');

      const childSchedule = await repo.scheduleOfChild(childId);
      const result = activity.enroll({ child, childSchedule, enrolledBy: user.id, now: this.now() });
      if (!result.ok) return result;

      await repo.save(activity);
      return ok({ activity, enrollment: result.value });
    });
  }
}
