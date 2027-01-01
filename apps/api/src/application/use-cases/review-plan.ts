import type { ActivityPlan } from '../../domain/planning/activity-plan.js';
import { weekLabel } from '../../domain/planning/week.js';
import { type Result, fail } from '../../domain/shared/result.js';
import type { User } from '../../domain/user/user.js';
import type { ActivityPlanRepository } from '../ports/activity-plan-repository.js';
import type { Clock } from '../ports/clock.js';
import type { AnnouncePlanChange } from './announce-plan-change.js';
import type { PlanUseCaseError } from './plan-error.js';

export type ReviewDecision = { type: 'approve' } | { type: 'request-changes'; comment: string };

export class ReviewPlan {
  constructor(
    private readonly plans: ActivityPlanRepository,
    private readonly announce: AnnouncePlanChange,
    private readonly now: Clock,
  ) {}

  async execute(
    reviewer: User,
    input: { planId: string; version: number; decision: ReviewDecision },
  ): Promise<Result<ActivityPlan, PlanUseCaseError>> {
    const plan = await this.plans.findById(input.planId);
    if (!plan) return fail('PLAN_NOT_FOUND');

    const { decision } = input;
    const reviewed =
      decision.type === 'approve'
        ? plan.approve(reviewer, input.version, this.now())
        : plan.requestChanges(reviewer, input.version, decision.comment, this.now());
    if (!reviewed.ok) return reviewed;
    if (!(await this.plans.save(reviewed.value))) return fail('STALE_VERSION');

    await this.announce.execute(reviewed.value, {
      recipients: [plan.authorId],
      text:
        decision.type === 'approve'
          ? `${reviewer.displayName} a validé ton planning (${weekLabel(plan.weekStart)})`
          : `${reviewer.displayName} demande des modifications : ${reviewed.value.reviewComment}`,
      link: `/planning/mine?week=${plan.weekStart}`,
    });
    return reviewed;
  }
}
