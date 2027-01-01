import { ActivityPlan, type PlanError, type PlanItem } from '../../domain/planning/activity-plan.js';
import { type Result, fail, ok } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityPlanRepository } from '../ports/activity-plan-repository.js';
import type { IdGenerator } from '../ports/id-generator.js';

export class SaveMyPlan {
  constructor(
    private readonly plans: ActivityPlanRepository,
    private readonly newId: IdGenerator,
  ) {}

  async execute(
    author: User,
    input: { weekStart: string; version: number; items: readonly Omit<PlanItem, 'id'>[] },
  ): Promise<Result<ActivityPlan, PlanError>> {
    const existing = await this.plans.findByAuthorAndWeek(author.id, input.weekStart);
    const plan = existing
      ? ok(existing)
      : ActivityPlan.start({ id: this.newId(), author, weekStart: input.weekStart });
    if (!plan.ok) return plan;

    const items = input.items.map((item) => ({ ...item, id: this.newId() }));
    const changed = plan.value.replaceItems(author, input.version, items);
    if (!changed.ok) return changed;
    return (await this.plans.save(changed.value)) ? changed : fail('STALE_VERSION');
  }
}
