import type { PlanError } from '../../domain/planning/activity-plan.js';

export type PlanUseCaseError = PlanError | 'PLAN_NOT_FOUND';
