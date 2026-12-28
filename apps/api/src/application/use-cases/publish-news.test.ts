import { describe, expect, it } from 'vitest';
import type { News } from '../../domain/news/news.js';
import type { User } from '../../domain/user/user.js';
import { InMemoryEventBus } from '../../testing/in-memory-event-bus.js';
import { InMemoryNotificationRepository } from '../../testing/in-memory-notification-repository.js';
import type { NewsRepository } from '../ports/news-repository.js';
import type { UserRepository } from '../ports/user-repository.js';
import { PublishNews } from './publish-news.js';

const samia: User = { id: 'd1', email: 'direction@animtech.test', displayName: 'Samia', role: 'direction' };
const lea: User = { id: 'u1', email: 'lea@animtech.test', displayName: 'Léa', role: 'animateur' };

function setup() {
  const saved: News[] = [];
  const news: NewsRepository = { save: async (n) => void saved.push(n), listRecent: async () => saved };
  const users = { listIds: async () => ['d1', 'u1', 'u2'] } as unknown as UserRepository;
  const notifications = new InMemoryNotificationRepository();
  const bus = new InMemoryEventBus();
  let seq = 0;
  const useCase = new PublishNews(
    news,
    users,
    notifications,
    bus,
    () => `id${++seq}`,
    () => new Date('2027-03-01T08:00:00Z'),
  );
  return { useCase, saved, notifications, bus };
}

describe('PublishNews', () => {
  it('publie, notifie tout le monde sauf l’auteur, puis diffuse sur le bus', async () => {
    const { useCase, saved, notifications, bus } = setup();
    const result = await useCase.execute(samia, { title: 'Réunion', body: 'Lundi 9h' });

    expect(result.ok).toBe(true);
    expect(saved).toHaveLength(1);
    expect(notifications.items.map((n) => n.userId)).toEqual(['u1', 'u2']);
    expect(bus.published.map((e) => e.type)).toEqual([
      'news.published',
      'notification.created',
      'notification.created',
    ]);
  });

  it('refuse un animateur', async () => {
    const { useCase, saved, bus } = setup();
    expect(await useCase.execute(lea, { title: 'x', body: 'y' })).toEqual({ ok: false, error: 'FORBIDDEN' });
    expect(saved).toHaveLength(0);
    expect(bus.published).toHaveLength(0);
  });

  it('refuse une actu sans titre', async () => {
    const { useCase } = setup();
    expect(await useCase.execute(samia, { title: ' ', body: 'y' })).toEqual({
      ok: false,
      error: 'EMPTY_TITLE',
    });
  });
});
