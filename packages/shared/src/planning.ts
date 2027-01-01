import { z } from 'zod';
import type { ActivitySummary } from './activity.js';
import type { RoomMember } from './chat.js';

export type PlanStatus = 'draft' | 'submitted' | 'approved' | 'changes_requested';

const AgeGroupSchema = z.enum(['all', '3-5', '6-11', '12-17']);
export type AgeGroup = z.infer<typeof AgeGroupSchema>;

const PlanItemInputSchema = z.object({
  day: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  title: z.string(),
  location: z.string(),
  ageGroup: AgeGroupSchema,
  notes: z.string(),
});
export type PlanItemInput = z.infer<typeof PlanItemInputSchema>;

export const VersionSchema = z.object({ version: z.int().min(0) });

export const SavePlanRequestSchema = VersionSchema.extend({ items: z.array(PlanItemInputSchema) });
export type SavePlanRequest = z.infer<typeof SavePlanRequestSchema>;

export const ReviewPlanRequestSchema = z.discriminatedUnion('type', [
  VersionSchema.extend({ type: z.literal('approve') }),
  VersionSchema.extend({ type: z.literal('request-changes'), comment: z.string() }),
]);
export type ReviewPlanRequest = z.infer<typeof ReviewPlanRequestSchema>;

export interface PlanItemView extends PlanItemInput {
  id: string;
}

export interface ActivityPlanView {
  id: string;
  weekStart: string;
  status: PlanStatus;
  items: PlanItemView[];
  reviewComment: string | null;
  submittedAt: string | null;
  version: number;
}

export interface AuthoredPlanView extends ActivityPlanView {
  author: RoomMember;
}

export interface MyPlanResponse {
  plan: ActivityPlanView | null;
}

export interface SharedPlanningView {
  weekStart: string;
  plans: AuthoredPlanView[];
  activities: ActivitySummary[];
}

export interface TeamPlanView {
  author: RoomMember;
  plan: AuthoredPlanView | null;
}
