import type { ActivityPlan } from '../../domain/planning/activity-plan.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityPlanRepository } from '../ports/activity-plan-repository.js';
import type { UserRepository } from '../ports/user-repository.js';

export interface AuthoredPlan {
  plan: ActivityPlan;
  author: User;
}

export async function withAuthors(
  plans: readonly ActivityPlan[],
  users: UserRepository,
): Promise<AuthoredPlan[]> {
  const authors = new Map((await users.findByIds(plans.map((p) => p.authorId))).map((u) => [u.id, u]));
  return plans.flatMap((plan) => {
    const author = authors.get(plan.authorId);
    return author ? [{ plan, author }] : [];
  });
}

export class ListPlansToReview {
  constructor(
    private readonly plans: ActivityPlanRepository,
    private readonly users: UserRepository,
  ) {}

  async execute(): Promise<AuthoredPlan[]> {
    return withAuthors(await this.plans.list({ statuses: ['submitted'] }), this.users);
  }
}
