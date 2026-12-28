import { describe, expect, it } from 'vitest';
import type { User } from '../user/user.js';
import { MAX_REASON_LENGTH, decideKick } from './room-ban.js';

const samia: User = { id: 'd1', email: 'd@a.test', displayName: 'Samia', role: 'direction' };
const autreDirection: User = { id: 'd2', email: 'd2@a.test', displayName: 'Paul', role: 'direction' };
const karim: User = { id: 'k', email: 'k@a.test', displayName: 'Karim', role: 'animateur' };
const lea: User = { id: 'l', email: 'l@a.test', displayName: 'Léa', role: 'animateur' };
const now = new Date('2027-03-01T08:00:00Z');

const kick = (moderator: User, target: User, reason?: string) =>
  decideKick({ moderator, target, activityId: 'a1', reason, now });

describe('decideKick', () => {
  it('la direction exclut un animateur, avec un motif nettoyé', () => {
    expect(kick(samia, karim, '  Hors sujet  ')).toEqual({
      ok: true,
      value: { activityId: 'a1', userId: 'k', bannedBy: 'd1', reason: 'Hors sujet', bannedAt: now },
    });
  });

  it('un motif vide devient null, un motif trop long est coupé', () => {
    expect(kick(samia, karim, '   ')).toMatchObject({ ok: true, value: { reason: null } });
    const long = kick(samia, karim, 'x'.repeat(500));
    expect(long.ok && long.value.reason).toHaveLength(MAX_REASON_LENGTH);
  });

  it.each([
    [lea, karim, 'FORBIDDEN'],
    [samia, samia, 'CANNOT_KICK_SELF'],
    [samia, autreDirection, 'CANNOT_KICK_DIRECTION'],
  ])('refuse %#', (moderator, target, error) => {
    expect(kick(moderator, target)).toEqual({ ok: false, error });
  });
});
