import type { Activity } from '../../domain/activity/activity.js';
import type { PlanStatus } from '../../domain/planning/activity-plan.js';
import { addDays, parisDay } from '../../domain/planning/week.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityPlanRepository } from '../ports/activity-plan-repository.js';
import type { ActivityRepository } from '../ports/activity-repository.js';
import type { UserRepository } from '../ports/user-repository.js';
import { type AuthoredPlan, withAuthors } from './list-plans-to-review.js';

export interface SharedPlanning {
  weekStart: string;
  plans: AuthoredPlan[];
  activities: Activity[];
}

export class GetSharedPlanning {
  constructor(
    private readonly plans: ActivityPlanRepository,
    private readonly activities: ActivityRepository,
    private readonly users: UserRepository,
  ) {}

  async execute(viewer: User, weekStart: string): Promise<SharedPlanning> {
    const statuses: PlanStatus[] = viewer.role === 'direction' ? ['approved', 'submitted'] : ['approved'];
    const lastDay = addDays(weekStart, 6);
    const [plans, activities] = await Promise.all([
      this.plans.list({ statuses, weekStart }),
      this.activities.list(),
    ]);
    return {
      weekStart,
      plans: await withAuthors(plans, this.users),
      activities: activities.filter((a) => {
        const day = parisDay(a.slot.start);
        return day >= weekStart && day <= lastDay;
      }),
    };
  }
}
