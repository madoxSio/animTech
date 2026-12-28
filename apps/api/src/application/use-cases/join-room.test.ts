import { describe, expect, it } from 'vitest';
import { Activity } from '../../domain/activity/activity.js';
import type { Message } from '../../domain/chat/message.js';
import { TimeSlot } from '../../domain/shared/time-slot.js';
import type { User } from '../../domain/user/user.js';
import { InMemoryActivityRepository } from '../../testing/in-memory-activity-repository.js';
import { InMemoryMessageRepository } from '../../testing/in-memory-message-repository.js';
import { InMemoryPresenceStore } from '../../testing/in-memory-presence-store.js';
import { InMemoryRoomBanRepository } from '../../testing/in-memory-room-ban-repository.js';
import type { FollowerRepository } from '../ports/follower-repository.js';
import type { UserRepository } from '../ports/user-repository.js';
import { HISTORY_SIZE, JoinRoom } from './join-room.js';

const karim: User = { id: 'k', email: 'k@a.test', displayName: 'Karim', role: 'animateur' };
const start = new Date('2027-03-06T08:00:00Z').getTime();

const message = (i: number): Message => ({
  id: `m${i}`,
  roomId: 'p',
  authorId: 'k',
  content: `Message ${i}`,
  sentAt: new Date(start + i * 1000),
  image: null,
});

function setup(count: number) {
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
    findByIds: async (ids: readonly string[]) => (ids.includes('k') ? [karim] : []),
  } as unknown as UserRepository;
  const followers: FollowerRepository = {
    follow: async () => {},
    unfollow: async () => {},
    followers: async () => [],
  };
  const bans = new InMemoryRoomBanRepository();
  const messages = new InMemoryMessageRepository(Array.from({ length: count }, (_, i) => message(i)));
  const useCase = new JoinRoom(
    new InMemoryActivityRepository([piscine]),
    messages,
    new InMemoryPresenceStore(),
    users,
    followers,
    bans,
  );
  return { useCase, bans };
}

describe('JoinRoom', () => {
  it('renvoie les derniers messages à la première connexion', async () => {
    const { useCase } = setup(80);
    const result = await useCase.execute(karim, 'p');
    if (!result.ok) throw new Error(result.error);
    expect(result.value.history).toHaveLength(HISTORY_SIZE);
    expect(result.value.history.at(-1)?.id).toBe('m79');
    expect(result.value.members).toEqual([karim]);
  });

  it('rattrape tous les messages manqués depuis le dernier reçu, même plus de 50', async () => {
    const { useCase } = setup(80);
    const result = await useCase.execute(karim, 'p', new Date(start + 10 * 1000));
    if (!result.ok) throw new Error(result.error);
    expect(result.value.history).toHaveLength(70);
    expect(result.value.history[0]?.id).toBe('m10');
  });

  it('refuse un salon inconnu ou une personne exclue', async () => {
    const { useCase, bans } = setup(0);
    expect(await useCase.execute(karim, 'zz')).toEqual({ ok: false, error: 'ROOM_NOT_FOUND' });
    await bans.save({ activityId: 'p', userId: 'k', bannedBy: 'd', reason: null, bannedAt: new Date() });
    expect(await useCase.execute(karim, 'p')).toEqual({ ok: false, error: 'ROOM_BANNED' });
  });
});
