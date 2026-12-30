import { describe, expect, it } from 'vitest';
import type { User } from '../../domain/user/user.js';
import { InMemoryImageStorage } from '../../testing/in-memory-image-storage.js';
import { InMemoryMessageRepository } from '../../testing/in-memory-message-repository.js';
import { InMemoryPresenceStore } from '../../testing/in-memory-presence-store.js';
import { InMemoryRoomBanRepository } from '../../testing/in-memory-room-ban-repository.js';
import { GetMessageImage } from './get-message-image.js';
import { SendImage } from './send-image.js';

const lea: User = { id: 'l', email: 'l@a.test', displayName: 'Léa', role: 'animateur' };
const karim: User = { id: 'k', email: 'k@a.test', displayName: 'Karim', role: 'animateur' };
const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const now = new Date('2027-03-06T08:00:00Z');

function setup() {
  const messages = new InMemoryMessageRepository();
  const images = new InMemoryImageStorage();
  const bans = new InMemoryRoomBanRepository();
  const presence = new InMemoryPresenceStore({ r1: ['l'] });
  const sendImage = new SendImage(
    messages,
    images,
    presence,
    () => 'm1',
    () => now,
  );
  return { messages, images, bans, sendImage, getImage: new GetMessageImage(messages, images, bans) };
}

describe('SendImage', () => {
  it('enregistre la photo avec sa légende, sans légende obligatoire', async () => {
    const { sendImage, images } = setup();
    const result = await sendImage.execute(lea, 'r1', png);
    expect(result).toEqual({
      ok: true,
      value: {
        id: 'm1',
        roomId: 'r1',
        authorId: 'l',
        content: '',
        sentAt: now,
        image: { mime: 'image/png', size: 11 },
      },
    });
    expect(images.stored.get('messages/m1')).toEqual({ mime: 'image/png', bytes: png });
  });

  it('refuse hors du salon ou si le fichier n’est pas une image', async () => {
    const { sendImage, messages } = setup();
    expect(await sendImage.execute(karim, 'r1', png)).toEqual({ ok: false, error: 'NOT_IN_ROOM' });
    expect(await sendImage.execute(lea, 'r1', new TextEncoder().encode('hello'))).toEqual({
      ok: false,
      error: 'IMAGE_TYPE_NOT_ALLOWED',
    });
    expect(messages.messages).toHaveLength(0);
  });

  it('refuse de servir un message dont l’image a disparu du stockage', async () => {
    const { sendImage, getImage, images } = setup();
    await sendImage.execute(lea, 'r1', png);
    images.stored.clear();
    expect(await getImage.execute(lea, 'm1')).toEqual({ ok: false, error: 'IMAGE_NOT_FOUND' });
  });
});

describe('GetMessageImage', () => {
  it('sert la photo, sauf à une personne exclue du salon', async () => {
    const { sendImage, getImage, bans } = setup();
    await sendImage.execute(lea, 'r1', png, 'Le pique-nique');
    expect(await getImage.execute(karim, 'm1')).toMatchObject({ ok: true, value: { mime: 'image/png' } });
    expect(await getImage.execute(karim, 'zz')).toEqual({ ok: false, error: 'IMAGE_NOT_FOUND' });

    await bans.save({ activityId: 'r1', userId: 'k', bannedBy: 'd', reason: null, bannedAt: now });
    expect(await getImage.execute(karim, 'm1')).toEqual({ ok: false, error: 'ROOM_BANNED' });
  });
});
