import { describe, expect, it } from 'vitest';
import { InMemoryPresenceStore } from '../../testing/in-memory-presence-store.js';
import { Activity } from '../../domain/activity/activity.js';
import type { Child } from '../../domain/child/child.js';
import { TimeSlot } from '../../domain/shared/time-slot.js';
import type { User } from '../../domain/user/user.js';
import { InMemoryActivityRepository } from '../../testing/in-memory-activity-repository.js';
import type { ChildRepository } from '../ports/child-repository.js';
import { EnrollChild } from './enroll-child.js';
import { UnenrollChild } from './unenroll-child.js';

const lea: User = { id: 'u1', email: 'lea@animtech.test', displayName: 'Léa', role: 'animateur' };
const lina: Child = { id: 'c1', firstName: 'Lina', lastName: 'Test', birthDate: new Date('2016-04-12') };
const now = new Date('2027-03-01T10:00:00Z');

const activity = (id: string, start: string, end: string, capacity = 12) =>
  Activity.restore({
    id,
    title: id,
    slot: TimeSlot.create(new Date(start), new Date(end)),
    capacity,
    staffCount: 1,
    status: 'open',
    enrollments: [],
    version: 0,
  });

function setup(memberIds = ['u1']) {
  const accro = activity('accro', '2027-03-06T08:00:00Z', '2027-03-06T16:00:00Z');
  const piscine = activity('piscine', '2027-03-06T09:00:00Z', '2027-03-06T11:00:00Z');
  const activities = new InMemoryActivityRepository([accro, piscine]);
  const children: ChildRepository = {
    findById: async (id) => (id === lina.id ? lina : null),
    list: async () => [lina],
  };
  const presence = new InMemoryPresenceStore({ accro: memberIds, piscine: memberIds, zz: memberIds });
  return {
    activities,
    accro,
    enroll: new EnrollChild(activities, children, presence, () => now),
    unenroll: new UnenrollChild(activities, presence),
  };
}

describe('EnrollChild', () => {
  it('inscrit le jeune, sauvegarde et verrouille activité + jeune', async () => {
    const { enroll, activities, accro } = setup();
    const result = await enroll.execute(lea, 'accro', 'c1');

    expect(result.ok).toBe(true);
    expect(accro.remainingPlaces).toBe(11);
    expect(activities.saved).toEqual([accro]);
    expect(activities.locks).toEqual([['accro', 'c1']]);
  });

  it('refuse un animateur qui n’est pas dans le salon', async () => {
    const { enroll, activities } = setup([]);
    expect(await enroll.execute(lea, 'accro', 'c1')).toEqual({ ok: false, error: 'NOT_IN_ROOM' });
    expect(activities.saved).toHaveLength(0);
  });

  it('refuse un jeune inconnu', async () => {
    const { enroll } = setup();
    expect(await enroll.execute(lea, 'accro', 'zz')).toEqual({ ok: false, error: 'CHILD_NOT_FOUND' });
  });

  it('refuse une activité inconnue', async () => {
    const { enroll } = setup();
    expect(await enroll.execute(lea, 'zz', 'c1')).toEqual({ ok: false, error: 'ACTIVITY_NOT_FOUND' });
  });

  it('transmet le refus du domaine sans rien sauvegarder', async () => {
    const { enroll, activities } = setup();
    await enroll.execute(lea, 'accro', 'c1');
    expect(await enroll.execute(lea, 'piscine', 'c1')).toEqual({ ok: false, error: 'SCHEDULE_CONFLICT' });
    expect(activities.saved).toHaveLength(1);
  });
});

describe('UnenrollChild', () => {
  it('désinscrit le jeune et sauvegarde', async () => {
    const { enroll, unenroll, accro } = setup();
    await enroll.execute(lea, 'accro', 'c1');
    const result = await unenroll.execute(lea, 'accro', 'c1');
    expect(result.ok).toBe(true);
    expect(accro.remainingPlaces).toBe(12);
  });

  it('refuse un jeune non inscrit', async () => {
    const { unenroll } = setup();
    expect(await unenroll.execute(lea, 'accro', 'c1')).toEqual({ ok: false, error: 'NOT_ENROLLED' });
  });
});
