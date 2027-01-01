import { describe, expect, it } from 'vitest';
import type { User } from '../user/user.js';
import {
  type CareRecord,
  type FollowUpKind,
  canView,
  createCareRecord,
  createFollowUp,
  pendingCalls,
} from './care-record.js';

const now = new Date('2027-03-01T15:00:00Z');
const input = {
  id: 'r1',
  childId: 'c1',
  recordedBy: 'u1',
  recordedAt: now,
  occurredAt: new Date('2027-03-01T14:50:00Z'),
  circumstances: ' Chute ',
  care: ' Pansement ',
  medication: null,
  alert: false,
};
const create = (patch: Partial<Parameters<typeof createCareRecord>[0]> = {}) =>
  createCareRecord({ ...input, ...patch });

function record(patch: Partial<CareRecord> = {}, done: FollowUpKind[] = []): CareRecord {
  const result = create();
  if (!result.ok) throw new Error(result.error);
  const followUps = done.map((kind) => ({ id: kind, kind, text: '', authorId: 'u1', createdAt: now }));
  return { ...result.value, followUps, ...patch };
}

describe('createCareRecord', () => {
  it('accepte un soin bénin et nettoie les textes', () => {
    expect(create()).toMatchObject({ ok: true, value: { circumstances: 'Chute', care: 'Pansement' } });
  });

  it.each([
    [{ occurredAt: new Date('2027-03-01T15:06:00Z') }, 'IN_THE_FUTURE'],
    [{ circumstances: ' ' }, 'EMPTY_CIRCUMSTANCES'],
    [{ care: '' }, 'EMPTY_CARE'],
    [{ care: 'x'.repeat(1001) }, 'TEXT_TOO_LONG'],
    [{ medication: { name: ' ', paiAndPrescription: true } }, 'EMPTY_MEDICATION'],
    [{ medication: { name: 'Ventoline', paiAndPrescription: false } }, 'MEDICATION_WITHOUT_PAI'],
  ])('refuse %o', (patch, error) => {
    expect(create(patch)).toEqual({ ok: false, error });
  });

  it('accepte un médicament avec PAI et ordonnance', () => {
    expect(create({ medication: { name: 'Ventoline', paiAndPrescription: true } })).toMatchObject({
      ok: true,
      value: { medication: 'Ventoline' },
    });
  });
});

describe('pendingCalls', () => {
  it('ne demande rien pour un soin bénin', () => {
    expect(pendingCalls(record())).toEqual([]);
  });

  it('demande le SAMU et la famille sur un signe d’alerte, jusqu’à ce que ce soit noté', () => {
    expect(pendingCalls(record({ alert: true }))).toEqual(['samu_called', 'family_informed']);
    expect(pendingCalls(record({ alert: true }, ['samu_called']))).toEqual(['family_informed']);
    expect(pendingCalls(record({ alert: true }, ['samu_called', 'family_informed']))).toEqual([]);
  });

  it('demande la famille dès que les pompiers sont intervenus', () => {
    expect(pendingCalls(record({}, ['firefighters_came']))).toEqual(['family_informed']);
  });
});

describe('canView', () => {
  const user = (id: string, role: User['role']): User => ({ id, role, email: '', displayName: id });
  const old = record({ occurredAt: new Date('2027-02-20T10:00:00Z') });

  it('montre les dernières 24 heures à toute l’équipe', () => {
    expect(canView(user('u2', 'animateur'), record(), now)).toBe(true);
  });

  it('réserve les soins plus anciens à leur auteur et à la direction', () => {
    expect(canView(user('u2', 'animateur'), old, now)).toBe(false);
    expect(canView(user('u1', 'animateur'), old, now)).toBe(true);
    expect(canView(user('d1', 'direction'), old, now)).toBe(true);
  });
});

describe('createFollowUp', () => {
  const followUp = { id: 'f1', text: ' ', authorId: 'u1', createdAt: now };

  it('refuse une note vide mais accepte un appel sans précision', () => {
    expect(createFollowUp({ ...followUp, kind: 'note' })).toEqual({ ok: false, error: 'EMPTY_NOTE' });
    expect(createFollowUp({ ...followUp, kind: 'samu_called' }).ok).toBe(true);
  });
});
