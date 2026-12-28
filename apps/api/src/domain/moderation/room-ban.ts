import { type Result, fail, ok } from '../shared/result.js';
import type { User } from '../user/user.js';

export const MAX_REASON_LENGTH = 200;

export type KickRefusal = 'FORBIDDEN' | 'CANNOT_KICK_SELF' | 'CANNOT_KICK_DIRECTION';

export interface RoomBan {
  readonly activityId: string;
  readonly userId: string;
  readonly bannedBy: string;
  readonly reason: string | null;
  readonly bannedAt: Date;
}

export function decideKick(input: {
  moderator: User;
  target: User;
  activityId: string;
  reason: string | undefined;
  now: Date;
}): Result<RoomBan, KickRefusal> {
  const { moderator, target } = input;
  if (moderator.role !== 'direction') return fail('FORBIDDEN');
  if (target.id === moderator.id) return fail('CANNOT_KICK_SELF');
  if (target.role === 'direction') return fail('CANNOT_KICK_DIRECTION');

  const reason = input.reason?.trim().slice(0, MAX_REASON_LENGTH) || null;
  return ok({
    activityId: input.activityId,
    userId: target.id,
    bannedBy: moderator.id,
    reason,
    bannedAt: input.now,
  });
}
