import type { ActivityPlan } from '../../domain/planning/activity-plan.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityPlanRepository } from '../ports/activity-plan-repository.js';

export class GetMyPlan {
  constructor(private readonly plans: ActivityPlanRepository) {}

  execute(author: User, weekStart: string): Promise<ActivityPlan | null> {
    return this.plans.findByAuthorAndWeek(author.id, weekStart);
  }
}
