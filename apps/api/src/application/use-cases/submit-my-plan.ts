import type { ActivityPlan } from '../../domain/planning/activity-plan.js';
import { weekLabel } from '../../domain/planning/week.js';
import { type Result, fail } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityPlanRepository } from '../ports/activity-plan-repository.js';
import type { Clock } from '../ports/clock.js';
import type { UserRepository } from '../ports/user-repository.js';
import type { AnnouncePlanChange } from './announce-plan-change.js';
import type { PlanUseCaseError } from './plan-error.js';

export class SubmitMyPlan {
  constructor(
    private readonly plans: ActivityPlanRepository,
    private readonly users: UserRepository,
    private readonly announce: AnnouncePlanChange,
    private readonly now: Clock,
  ) {}

  async execute(
    author: User,
    input: { weekStart: string; version: number },
  ): Promise<Result<ActivityPlan, PlanUseCaseError>> {
    const plan = await this.plans.findByAuthorAndWeek(author.id, input.weekStart);
    if (!plan) return fail('PLAN_NOT_FOUND');

    const submitted = plan.submit(author, input.version, this.now());
    if (!submitted.ok) return submitted;
    if (!(await this.plans.save(submitted.value))) return fail('STALE_VERSION');

    const directors = (await this.users.listAll()).filter((u) => u.role === 'direction');
    await this.announce.execute(submitted.value, {
      recipients: directors.map((u) => u.id),
      text: `${author.displayName} a envoyé son planning à valider (${weekLabel(input.weekStart)})`,
      link: '/planning/review',
    });
    return submitted;
  }
}
