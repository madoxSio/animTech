import type { ActivityPlan, PlanItem } from '../../domain/planning/activity-plan.js';
import { weekLabel } from '../../domain/planning/week.js';
import { type Result, fail } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityPlanRepository } from '../ports/activity-plan-repository.js';
import type { IdGenerator } from '../ports/id-generator.js';
import type { AnnouncePlanChange } from './announce-plan-change.js';
import type { PlanUseCaseError } from './plan-error.js';

export class EditPlan {
  constructor(
    private readonly plans: ActivityPlanRepository,
    private readonly announce: AnnouncePlanChange,
    private readonly newId: IdGenerator,
  ) {}

  async execute(
    editor: User,
    input: { planId: string; version: number; items: readonly Omit<PlanItem, 'id'>[] },
  ): Promise<Result<ActivityPlan, PlanUseCaseError>> {
    if (editor.role !== 'direction') return fail('FORBIDDEN');
    const plan = await this.plans.findById(input.planId);
    if (!plan) return fail('PLAN_NOT_FOUND');

    const items = input.items.map((item) => ({ ...item, id: this.newId() }));
    const edited = plan.replaceItems(editor, input.version, items);
    if (!edited.ok) return edited;
    if (!(await this.plans.save(edited.value))) return fail('STALE_VERSION');

    await this.announce.execute(edited.value, {
      recipients: [plan.authorId],
      text: `${editor.displayName} a modifié ton planning (${weekLabel(plan.weekStart)})`,
      link: `/planning/mine?week=${plan.weekStart}`,
    });
    return edited;
  }
}
