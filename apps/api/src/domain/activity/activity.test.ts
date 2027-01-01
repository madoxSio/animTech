import { describe, expect, it } from 'vitest';
import type { Child } from '../child/child.js';
import { TimeSlot } from '../shared/time-slot.js';
import { Activity, type ActivityProps } from './activity.js';

const saturday = TimeSlot.create(new Date('2027-03-06T09:00:00Z'), new Date('2027-03-06T17:00:00Z'));
const now = new Date('2027-03-01T10:00:00Z');

const child = (id: string, birth = '2016-05-10'): Child => ({
  id,
  firstName: id,
  lastName: 'Test',
  birthDate: new Date(birth),
});

const activity = (overrides: Partial<ActivityProps> = {}) =>
  Activity.restore({
    id: 'a1',
    title: 'Accrobranche',
    slot: saturday,
    capacity: 12,
    staffCount: 1,
    status: 'open',
    enrollments: [],
    version: 0,
    ...overrides,
  });

const enroll = (a: Activity, c: Child, childSchedule: TimeSlot[] = []) =>
  a.enroll({ child: c, childSchedule, enrolledBy: 'u1', now });

describe('Activity.enroll', () => {
  it("inscrit un jeune et calcule son âge à la date de l'activité", () => {
    const a = activity();
    const result = enroll(a, child('lina', '2016-05-10'));
    expect(result).toEqual({ ok: true, value: expect.objectContaining({ childId: 'lina', age: 10 }) });
    expect(a.remainingPlaces).toBe(11);
  });

  it('refuse si l’activité est close', () => {
    expect(enroll(activity({ status: 'closed' }), child('lina'))).toEqual({
      ok: false,
      error: 'ACTIVITY_CLOSED',
    });
  });

  it('refuse un jeune déjà inscrit', () => {
    const a = activity();
    enroll(a, child('lina'));
    expect(enroll(a, child('lina'))).toEqual({ ok: false, error: 'ALREADY_ENROLLED' });
  });

  it('refuse quand il n’y a plus de place', () => {
    const a = activity({ capacity: 1, staffCount: 2 });
    enroll(a, child('lina'));
    expect(enroll(a, child('noah'))).toEqual({ ok: false, error: 'ACTIVITY_FULL' });
  });

  it('refuse si le jeune a déjà une activité sur le créneau', () => {
    const morning = TimeSlot.create(new Date('2027-03-06T10:00:00Z'), new Date('2027-03-06T11:00:00Z'));
    expect(enroll(activity(), child('lina'), [morning])).toEqual({ ok: false, error: 'SCHEDULE_CONFLICT' });
  });

  it('accepte 12 jeunes de 6 ans et plus pour 1 animateur, pas 13', () => {
    const a = activity({ capacity: 20 });
    for (let i = 0; i < 12; i++) expect(enroll(a, child(`c${i}`)).ok).toBe(true);
    expect(enroll(a, child('c12'))).toEqual({ ok: false, error: 'SUPERVISION_RATIO_EXCEEDED' });
  });

  it('applique 1 pour 8 aux moins de 6 ans', () => {
    const a = activity({ capacity: 20 });
    for (let i = 0; i < 8; i++) expect(enroll(a, child(`p${i}`, '2022-01-01')).ok).toBe(true);
    expect(enroll(a, child('p8', '2022-01-01'))).toEqual({ ok: false, error: 'SUPERVISION_RATIO_EXCEEDED' });
  });
});

describe('Activity.unenroll', () => {
  it('libère la place et augmente la version', () => {
    const a = activity({ capacity: 1 });
    enroll(a, child('lina'));
    const before = a.version;
    expect(a.unenroll('lina').ok).toBe(true);
    expect(a.remainingPlaces).toBe(1);
    expect(a.version).toBe(before + 1);
  });

  it('refuse un jeune qui n’est pas inscrit', () => {
    expect(activity().unenroll('lina')).toEqual({ ok: false, error: 'NOT_ENROLLED' });
  });

  it('refuse quand l’activité est close', () => {
    const a = activity();
    enroll(a, child('lina'));
    a.close();
    expect(a.unenroll('lina')).toEqual({ ok: false, error: 'ACTIVITY_CLOSED' });
  });
});

describe('Activity.version', () => {
  it('augmente à chaque inscription acceptée, pas sur un refus', () => {
    const a = activity({ capacity: 1 });
    enroll(a, child('lina'));
    expect(a.version).toBe(1);
    enroll(a, child('noah'));
    expect(a.version).toBe(1);
  });
});
