import { expect, it } from 'vitest';
import { Activity } from '../../domain/activity/activity.js';
import type { Child } from '../../domain/child/child.js';
import { TimeSlot } from '../../domain/shared/time-slot.js';
import { InMemoryActivityRepository } from '../../testing/in-memory-activity-repository.js';
import { ListCandidates } from './list-candidates.js';

const child = (id: string): Child => ({
  id,
  firstName: id,
  lastName: 'Test',
  birthDate: new Date('2016-04-12'),
});
const activity = (id: string, hours: [string, string], enrolled: string[]) =>
  Activity.restore({
    id,
    title: id,
    slot: TimeSlot.create(new Date(`2027-03-06T${hours[0]}:00Z`), new Date(`2027-03-06T${hours[1]}:00Z`)),
    capacity: 12,
    staffCount: 1,
    status: 'open',
    version: 0,
    enrollments: enrolled.map((childId) => ({ childId, age: 10, enrolledBy: 'u1', enrolledAt: new Date() })),
  });

const activities = new InMemoryActivityRepository([
  activity('accro', ['08:00', '16:00'], ['lina']),
  activity('piscine', ['09:00', '11:00'], ['aya']),
]);
const children = { findById: async () => null, list: async () => ['lina', 'aya', 'noah'].map(child) };
const listCandidates = new ListCandidates(activities, children);

it('annonce pour chaque jeune le refus que donnerait le serveur', async () => {
  const candidates = await listCandidates.execute('piscine');
  expect(candidates?.map((c) => [c.child.id, c.refusal, c.conflictTitle])).toEqual([
    ['lina', 'SCHEDULE_CONFLICT', 'accro'],
    ['aya', 'ALREADY_ENROLLED', null],
    ['noah', null, null],
  ]);
});

it('ne trouve pas une activité inconnue', async () => {
  expect(await listCandidates.execute('zz')).toBeNull();
});
