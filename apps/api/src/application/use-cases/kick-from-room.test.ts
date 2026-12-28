import { describe, expect, it } from 'vitest';
import { Activity } from '../../domain/activity/activity.js';
import { TimeSlot } from '../../domain/shared/time-slot.js';
import type { User } from '../../domain/user/user.js';
import { InMemoryActivityRepository } from '../../testing/in-memory-activity-repository.js';
import { InMemoryEventBus } from '../../testing/in-memory-event-bus.js';
import { InMemoryNotificationRepository } from '../../testing/in-memory-notification-repository.js';
import { InMemoryPresenceStore } from '../../testing/in-memory-presence-store.js';
import { InMemoryRoomBanRepository } from '../../testing/in-memory-room-ban-repository.js';
import type { FollowerRepository } from '../ports/follower-repository.js';
import type { UserRepository } from '../ports/user-repository.js';
import { KickFromRoom } from './kick-from-room.js';
import { UnbanFromRoom } from './unban-from-room.js';

const samia: User = { id: 'd1', email: 'd@a.test', displayName: 'Samia', role: 'direction' };
const karim: User = { id: 'k', email: 'k@a.test', displayName: 'Karim', role: 'animateur' };
const lea: User = { id: 'l', email: 'l@a.test', displayName: 'Léa', role: 'animateur' };
const everyone = [samia, karim, lea];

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
  const users = {
    findById: async (id: string) => everyone.find((u) => u.id === id) ?? null,
    findByIds: async (ids: readonly string[]) => everyone.filter((u) => ids.includes(u.id)),
  } as unknown as UserRepository;
  const unfollowed: string[] = [];
  const followers: FollowerRepository = {
    follow: async () => {},
    unfollow: async (_a, userId) => void unfollowed.push(userId),
    followers: async () => [],
  };
  const bans = new InMemoryRoomBanRepository();
  const presence = new InMemoryPresenceStore({ p: ['d1', 'k', 'l'] });
  const notifications = new InMemoryNotificationRepository();
  const bus = new InMemoryEventBus();
  const kick = new KickFromRoom(
    new InMemoryActivityRepository([piscine]),
    users,
    bans,
    followers,
    presence,
    notifications,
    bus,
    () => 'n1',
    () => new Date('2027-03-01T08:00:00Z'),
  );
  return { kick, unban: new UnbanFromRoom(bans, users), bans, presence, notifications, bus, unfollowed };
}

describe('KickFromRoom', () => {
  it('exclut, retire de la présence et des abonnés, notifie la personne', async () => {
    const { kick, bans, presence, notifications, bus, unfollowed } = setup();
    const result = await kick.execute(samia, 'p', 'k', 'Hors sujet');

    expect(result.ok && result.value.members.map((u) => u.id)).toEqual(['d1', 'l']);
    expect(result.ok && result.value.banned.map((u) => u.id)).toEqual(['k']);
    expect(await bans.isBanned('p', 'k')).toBe(true);
    expect(await presence.members('p')).not.toContain('k');
    expect(unfollowed).toEqual(['k']);
    expect(notifications.items[0]).toMatchObject({
      userId: 'k',
      kind: 'moderation',
      text: "Samia t'a exclu(e) de Piscine : Hors sujet",
    });
    expect(bus.published.map((e) => e.type)).toEqual(['notification.created', 'dashboard.stale']);
  });

  it('transmet le refus du domaine sans rien changer', async () => {
    const { kick, bans, notifications } = setup();
    expect(await kick.execute(lea, 'p', 'k', undefined)).toEqual({ ok: false, error: 'FORBIDDEN' });
    expect(bans.bans).toHaveLength(0);
    expect(notifications.items).toHaveLength(0);
  });

  it('refuse une personne ou une activité inconnue', async () => {
    const { kick } = setup();
    expect(await kick.execute(samia, 'p', 'zz', undefined)).toEqual({ ok: false, error: 'USER_NOT_FOUND' });
    expect(await kick.execute(samia, 'zz', 'k', undefined)).toEqual({
      ok: false,
      error: 'ACTIVITY_NOT_FOUND',
    });
  });
});

describe('UnbanFromRoom', () => {
  it('réintègre la personne (direction seulement)', async () => {
    const { kick, unban, bans } = setup();
    await kick.execute(samia, 'p', 'k', undefined);
    expect(await unban.execute(lea, 'p', 'k')).toEqual({ ok: false, error: 'FORBIDDEN' });
    expect(await unban.execute(samia, 'p', 'k')).toEqual({ ok: true, value: [] });
    expect(await bans.isBanned('p', 'k')).toBe(false);
  });
});
