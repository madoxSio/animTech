import { z } from 'zod';
import { FOLLOW_UP_KINDS } from './limits.js';

export type FollowUpKind = (typeof FOLLOW_UP_KINDS)[number];
export type PendingCall = 'samu_called' | 'family_informed';

export interface StaffRef {
  id: string;
  displayName: string;
}

export interface FollowUpItem {
  id: string;
  kind: FollowUpKind;
  text: string;
  author: StaffRef;
  createdAt: string;
}

export interface CareRecordItem {
  id: string;
  childId: string;
  occurredAt: string;
  recordedBy: StaffRef;
  circumstances: string;
  care: string;
  medication: string | null;
  alert: boolean;
  followUps: FollowUpItem[];
  pendingCalls: PendingCall[];
}

export interface InfirmaryInfo {
  structureName: string;
  manager: string;
  deputy: string;
  careTeam: string;
  kitLocation: string;
}

export interface InfirmarySnapshot {
  info: InfirmaryInfo;
  records: CareRecordItem[];
}

export const RecordCareRequestSchema = z.object({
  childId: z.uuid(),
  occurredAt: z.iso.datetime().transform((value) => new Date(value)),
  circumstances: z.string(),
  care: z.string(),
  medication: z.object({ name: z.string(), paiAndPrescription: z.boolean() }).nullable(),
  alert: z.boolean(),
  samuCalled: z.boolean(),
  firefightersCame: z.boolean(),
  familyInformed: z.boolean(),
});
export type RecordCareRequest = z.input<typeof RecordCareRequestSchema>;

export const AddFollowUpRequestSchema = z.object({ kind: z.enum(FOLLOW_UP_KINDS), text: z.string() });
export type AddFollowUpRequest = z.infer<typeof AddFollowUpRequestSchema>;

export const InfirmaryInfoSchema = z.object({
  structureName: z.string(),
  manager: z.string(),
  deputy: z.string(),
  careTeam: z.string(),
  kitLocation: z.string(),
});
