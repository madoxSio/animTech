import type { ActivityPlan } from '../../domain/planning/activity-plan.js';
import { type Result, fail } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityPlanRepository } from '../ports/activity-plan-repository.js';
import type { AnnouncePlanChange } from './announce-plan-change.js';
import type { PlanUseCaseError } from './plan-error.js';

export class WithdrawMyPlan {
  constructor(
    private readonly plans: ActivityPlanRepository,
    private readonly announce: AnnouncePlanChange,
  ) {}

  async execute(
    author: User,
    input: { weekStart: string; version: number },
  ): Promise<Result<ActivityPlan, PlanUseCaseError>> {
    const plan = await this.plans.findByAuthorAndWeek(author.id, input.weekStart);
    if (!plan) return fail('PLAN_NOT_FOUND');

    const withdrawn = plan.withdraw(author, input.version);
    if (!withdrawn.ok) return withdrawn;
    if (!(await this.plans.save(withdrawn.value))) return fail('STALE_VERSION');

    await this.announce.execute(withdrawn.value);
    return withdrawn;
  }
}
