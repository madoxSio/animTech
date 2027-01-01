import { type Result, fail, ok } from '../shared/result.js';
import type { User } from '../user/user.js';

export type FollowUpKind = 'samu_called' | 'firefighters_came' | 'family_informed' | 'note';
export type PendingCall = 'samu_called' | 'family_informed';

export const MAX_TEXT = 1000;
export const MAX_MEDICATION = 120;
export const CLOCK_TOLERANCE_MS = 5 * 60 * 1000;
export const TEAM_VISIBILITY_MS = 24 * 60 * 60 * 1000;

export interface FollowUp {
  readonly id: string;
  readonly kind: FollowUpKind;
  readonly text: string;
  readonly authorId: string;
  readonly createdAt: Date;
}

export interface CareRecord {
  readonly id: string;
  readonly childId: string;
  readonly occurredAt: Date;
  readonly recordedAt: Date;
  readonly recordedBy: string;
  readonly circumstances: string;
  readonly care: string;
  readonly medication: string | null;
  readonly alert: boolean;
  readonly followUps: readonly FollowUp[];
}

export interface CareInput {
  childId: string;
  occurredAt: Date;
  circumstances: string;
  care: string;
  medication: { name: string; paiAndPrescription: boolean } | null;
  alert: boolean;
}

export type CareRefusal =
  | 'IN_THE_FUTURE'
  | 'EMPTY_CIRCUMSTANCES'
  | 'EMPTY_CARE'
  | 'EMPTY_MEDICATION'
  | 'TEXT_TOO_LONG'
  | 'MEDICATION_WITHOUT_PAI';

export function createCareRecord(
  input: CareInput & { id: string; recordedBy: string; recordedAt: Date },
): Result<CareRecord, CareRefusal> {
  const circumstances = input.circumstances.trim();
  const care = input.care.trim();
  const medication = input.medication?.name.trim() ?? null;

  if (input.occurredAt.getTime() > input.recordedAt.getTime() + CLOCK_TOLERANCE_MS) {
    return fail('IN_THE_FUTURE');
  }
  if (circumstances === '') return fail('EMPTY_CIRCUMSTANCES');
  if (care === '') return fail('EMPTY_CARE');
  if (medication === '') return fail('EMPTY_MEDICATION');
  if (circumstances.length > MAX_TEXT || care.length > MAX_TEXT) return fail('TEXT_TOO_LONG');
  if (medication && medication.length > MAX_MEDICATION) return fail('TEXT_TOO_LONG');
  if (input.medication && !input.medication.paiAndPrescription) return fail('MEDICATION_WITHOUT_PAI');

  return ok({
    id: input.id,
    childId: input.childId,
    occurredAt: input.occurredAt,
    recordedAt: input.recordedAt,
    recordedBy: input.recordedBy,
    circumstances,
    care,
    medication,
    alert: input.alert,
    followUps: [],
  });
}

export const hasFollowUp = (record: CareRecord, kind: FollowUpKind): boolean =>
  record.followUps.some((f) => f.kind === kind);

export const isUrgent = (record: CareRecord): boolean =>
  record.alert || hasFollowUp(record, 'samu_called') || hasFollowUp(record, 'firefighters_came');

export function pendingCalls(record: CareRecord): PendingCall[] {
  const calls: PendingCall[] = [];
  if (record.alert && !hasFollowUp(record, 'samu_called')) calls.push('samu_called');
  if (isUrgent(record) && !hasFollowUp(record, 'family_informed')) calls.push('family_informed');
  return calls;
}

export const canView = (viewer: User, record: CareRecord, now: Date): boolean =>
  viewer.role === 'direction' ||
  record.recordedBy === viewer.id ||
  now.getTime() - record.occurredAt.getTime() < TEAM_VISIBILITY_MS;

export type FollowUpRefusal = 'EMPTY_NOTE' | 'TEXT_TOO_LONG';

export function createFollowUp(input: FollowUp): Result<FollowUp, FollowUpRefusal> {
  const text = input.text.trim();
  if (input.kind === 'note' && text === '') return fail('EMPTY_NOTE');
  if (text.length > MAX_TEXT) return fail('TEXT_TOO_LONG');
  return ok({ ...input, text });
}
