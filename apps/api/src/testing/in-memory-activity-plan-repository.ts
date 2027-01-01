import type { ActivityPlanRepository, PlanFilter } from '../application/ports/activity-plan-repository.js';
import type { ActivityPlan } from '../domain/planning/activity-plan.js';

export class InMemoryActivityPlanRepository implements ActivityPlanRepository {
  readonly plans = new Map<string, ActivityPlan>();

  async findById(id: string) {
    return this.plans.get(id) ?? null;
  }

  async findByAuthorAndWeek(authorId: string, weekStart: string) {
    return [...this.plans.values()].find((p) => p.authorId === authorId && p.weekStart === weekStart) ?? null;
  }

  async list({ statuses, weekStart }: PlanFilter) {
    return [...this.plans.values()].filter(
      (p) => statuses.includes(p.status) && (weekStart === undefined || p.weekStart === weekStart),
    );
  }

  async save(plan: ActivityPlan) {
    if ((this.plans.get(plan.id)?.version ?? 0) !== plan.version - 1) return false;
    this.plans.set(plan.id, plan);
    return true;
  }
}
