import type { ActivityPlan } from '../../domain/planning/activity-plan.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityPlanRepository } from '../ports/activity-plan-repository.js';
import type { UserRepository } from '../ports/user-repository.js';

export interface TeamPlan {
  author: User;
  plan: ActivityPlan | null;
}

export class GetTeamPlans {
  constructor(
    private readonly plans: ActivityPlanRepository,
    private readonly users: UserRepository,
  ) {}

  async execute(weekStart: string): Promise<TeamPlan[]> {
    const [users, plans] = await Promise.all([
      this.users.listAll(),
      this.plans.list({ statuses: ['submitted', 'approved', 'changes_requested'], weekStart }),
    ]);
    return users
      .filter((u) => u.role === 'animateur')
      .map((author) => ({ author, plan: plans.find((p) => p.authorId === author.id) ?? null }));
  }
}
