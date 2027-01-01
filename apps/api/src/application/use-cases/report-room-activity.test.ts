import { describe, expect, it } from 'vitest';
import { Activity } from '../../domain/activity/activity.js';
import { TimeSlot } from '../../domain/shared/time-slot.js';
import type { User } from '../../domain/user/user.js';
import { InMemoryActivityRepository } from '../../testing/in-memory-activity-repository.js';
import { InMemoryEventBus } from '../../testing/in-memory-event-bus.js';
import { InMemoryNotificationRepository } from '../../testing/in-memory-notification-repository.js';
import { InMemoryPresenceStore } from '../../testing/in-memory-presence-store.js';
import type { FollowerRepository } from '../ports/follower-repository.js';
import { ReportRoomActivity } from './report-room-activity.js';

const karim: User = { id: 'k', email: 'karim@animtech.test', displayName: 'Karim', role: 'animateur' };

function setup() {
  const piscine = Activity.restore({
    id: 'p',
    title: 'Piscine',
    slot: TimeSlot.create(new Date('2027-03-06T09:00:00Z'), new Date('2027-03-06T11:00:00Z')),
    capacity: 12,
    staffCount: 1,
    status: 'open',
    enrollments: [],
    version: 0,
  });
  const followers: FollowerRepository = {
    follow: async () => {},
    unfollow: async () => {},
    followers: async () => ['k', 'lea', 'ines'],
  };
  const presence = new InMemoryPresenceStore({ p: ['k', 'ines'] });
  const notifications = new InMemoryNotificationRepository();
  const bus = new InMemoryEventBus();
  const useCase = new ReportRoomActivity(
    new InMemoryActivityRepository([piscine]),
    {
      findById: async () => ({
        id: 'c1',
        firstName: 'Aya',
        lastName: 'Test',
        birthDate: new Date('2017-01-01'),
      }),
      list: async () => [],
    },
    followers,
    presence,
    notifications,
    bus,
    () => 'n1',
    () => new Date('2027-03-01T08:00:00Z'),
  );
  return { useCase, notifications, bus };
}

describe('ReportRoomActivity', () => {
  it('notifie seulement les abonnés absents du salon, jamais l’auteur', async () => {
    const { useCase, notifications } = setup();
    await useCase.execute({ kind: 'message', activityId: 'p', actor: karim, content: 'On part !' });

    expect(notifications.items).toHaveLength(1);
    expect(notifications.items[0]).toMatchObject({
      userId: 'lea',
      kind: 'message',
      text: 'Karim dans Piscine : On part !',
      link: '/activities/p',
    });
  });

  it('décrit une inscription avec le prénom du jeune', async () => {
    const { useCase, notifications } = setup();
    await useCase.execute({
      kind: 'enrollment',
      activityId: 'p',
      actor: karim,
      change: 'enrolled',
      childId: 'c1',
    });
    expect(notifications.items[0]?.text).toBe('Karim dans Piscine : a inscrit Aya');
  });

  it('signale toujours au tableau de bord que l’état a changé', async () => {
    const { useCase, bus, notifications } = setup();
    await useCase.execute({ kind: 'presence', activityId: 'p' });
    expect(notifications.items).toHaveLength(0);
    expect(bus.published).toEqual([{ type: 'dashboard.stale' }]);
  });
});
