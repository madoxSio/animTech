import { describe, expect, it } from 'vitest';
import { InMemoryPresenceStore } from '../../testing/in-memory-presence-store.js';
import type { Message } from '../../domain/chat/message.js';
import type { User } from '../../domain/user/user.js';
import type { MessageRepository } from '../ports/message-repository.js';
import { SendMessage } from './send-message.js';

const lea: User = { id: 'u1', email: 'lea@animtech.test', displayName: 'Léa', role: 'animateur' };

function setup(memberIds: string[]) {
  const saved: Message[] = [];
  const messages: MessageRepository = {
    save: async (m) => {
      saved.push(m);
    },
    listRecent: async () => [],
    listSince: async () => [],
    saveWithImage: async () => {},
    findImage: async () => null,
    countByRoomSince: async () => new Map(),
  };
  const presence = new InMemoryPresenceStore({ r1: memberIds });
  const now = new Date('2027-03-06T08:00:00Z');
  const useCase = new SendMessage(
    messages,
    presence,
    () => 'm1',
    () => now,
  );
  return { useCase, saved, now };
}

describe('SendMessage', () => {
  it('enregistre le message d’un membre du salon', async () => {
    const { useCase, saved, now } = setup(['u1']);
    const result = await useCase.execute(lea, 'r1', ' On part dans 5 min ');
    expect(result).toEqual({
      ok: true,
      value: {
        id: 'm1',
        roomId: 'r1',
        authorId: 'u1',
        content: 'On part dans 5 min',
        sentAt: now,
        image: null,
      },
    });
    expect(saved).toHaveLength(1);
  });

  it('refuse un utilisateur qui n’a pas rejoint le salon', async () => {
    const { useCase, saved } = setup([]);
    expect(await useCase.execute(lea, 'r1', 'Salut')).toEqual({ ok: false, error: 'NOT_IN_ROOM' });
    expect(saved).toHaveLength(0);
  });

  it('ne sauvegarde pas un message vide', async () => {
    const { useCase, saved } = setup(['u1']);
    expect(await useCase.execute(lea, 'r1', '  ')).toEqual({ ok: false, error: 'EMPTY_MESSAGE' });
    expect(saved).toHaveLength(0);
  });
});
