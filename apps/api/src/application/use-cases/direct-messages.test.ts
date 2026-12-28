import { describe, expect, it } from 'vitest';
import type { User } from '../../domain/user/user.js';
import { InMemoryDirectMessageRepository } from '../../testing/in-memory-direct-message-repository.js';
import type { UserRepository } from '../ports/user-repository.js';
import { GetConversation } from './get-conversation.js';
import { ListContacts } from './list-contacts.js';
import { MarkConversationRead } from './mark-conversation-read.js';
import { SendDirectMessage } from './send-direct-message.js';

const lea: User = { id: 'l', email: 'l@a.test', displayName: 'Léa', role: 'animateur' };
const karim: User = { id: 'k', email: 'k@a.test', displayName: 'Karim', role: 'animateur' };
const samia: User = { id: 'd', email: 'd@a.test', displayName: 'Samia', role: 'direction' };
const everyone = [lea, karim, samia];

function setup() {
  const users = {
    findById: async (id: string) => everyone.find((u) => u.id === id) ?? null,
    listAll: async () => everyone,
  } as unknown as UserRepository;
  const messages = new InMemoryDirectMessageRepository();
  let n = 0;
  let clock = new Date('2027-03-06T08:00:00Z').getTime();
  const now = () => new Date((clock += 1000));
  return {
    send: new SendDirectMessage(users, messages, () => `dm${++n}`, now),
    conversation: new GetConversation(users, messages),
    read: new MarkConversationRead(messages, now),
    contacts: new ListContacts(users, messages),
  };
}

describe('messages privés', () => {
  it('la conversation contient les messages des deux sens, dans l’ordre', async () => {
    const { send, conversation } = setup();
    await send.execute(karim, 'l', 'Salut Léa');
    await send.execute(lea, 'k', 'Coucou');
    await send.execute(samia, 'l', 'Réunion à 18h');

    const result = await conversation.execute(lea, 'k');
    if (!result.ok) throw new Error(result.error);
    expect(result.value.contact).toEqual(karim);
    expect(result.value.messages.map((m) => m.content)).toEqual(['Salut Léa', 'Coucou']);
  });

  it('compte les non-lus par contact, puis les remet à zéro à la lecture', async () => {
    const { send, read, contacts } = setup();
    await send.execute(karim, 'l', 'Un');
    await send.execute(karim, 'l', 'Deux');
    await send.execute(samia, 'l', 'Trois');

    const unread = async () =>
      Object.fromEntries((await contacts.execute(lea)).map((c) => [c.user.id, c.unread]));
    expect(await unread()).toEqual({ k: 2, d: 1 });

    await read.execute(lea, 'k');
    expect(await unread()).toEqual({ k: 0, d: 1 });
  });

  it('refuse un destinataire inconnu ou soi-même', async () => {
    const { send, conversation } = setup();
    expect(await send.execute(lea, 'zz', 'Allô')).toEqual({ ok: false, error: 'USER_NOT_FOUND' });
    expect(await send.execute(lea, 'l', 'Allô')).toEqual({ ok: false, error: 'CANNOT_MESSAGE_SELF' });
    expect(await conversation.execute(lea, 'l')).toEqual({ ok: false, error: 'CANNOT_MESSAGE_SELF' });
  });
});
