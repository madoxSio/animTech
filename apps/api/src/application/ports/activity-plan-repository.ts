import type { ActivityPlan, PlanStatus } from '../../domain/planning/activity-plan.js';

export interface PlanFilter {
  statuses: readonly PlanStatus[];
  weekStart?: string;
}

export interface ActivityPlanRepository {
  findById(id: string): Promise<ActivityPlan | null>;
  findByAuthorAndWeek(authorId: string, weekStart: string): Promise<ActivityPlan | null>;
  list(filter: PlanFilter): Promise<ActivityPlan[]>;
  /** Renvoie false si une autre version a été enregistrée entre-temps. */
  save(plan: ActivityPlan): Promise<boolean>;
}
