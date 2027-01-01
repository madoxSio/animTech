import type { EnrollmentRefusal } from '../../domain/activity/activity.js';
import type { Child } from '../../domain/child/child.js';
import type { ActivityRepository } from '../ports/activity-repository.js';
import type { ChildRepository } from '../ports/child-repository.js';

export interface Candidate {
  child: Child;
  refusal: EnrollmentRefusal | null;
  conflictTitle: string | null;
}

export class ListCandidates {
  constructor(
    private readonly activities: ActivityRepository,
    private readonly children: ChildRepository,
  ) {}

  async execute(activityId: string): Promise<Candidate[] | null> {
    const [activities, children] = await Promise.all([this.activities.list(), this.children.list()]);
    const target = activities.find((a) => a.id === activityId);
    if (!target) return null;

    return children.map((child) => {
      const enrolledIn = activities.filter((a) => a.enrollments.some((e) => e.childId === child.id));
      const refusal = target.refusalFor(
        child,
        enrolledIn.map((a) => a.slot),
      );
      const conflict =
        refusal === 'SCHEDULE_CONFLICT' ? enrolledIn.find((a) => a.slot.overlaps(target.slot)) : undefined;
      return { child, refusal, conflictTitle: conflict?.title ?? null };
    });
  }
}
