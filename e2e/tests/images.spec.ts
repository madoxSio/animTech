import { expect } from '@playwright/test';
import { ACCOUNTS, joinRoom, members, messages, test } from './helpers';

const ROOM = 'Sortie accrobranche';
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGP438CAFWEXHbQSAKmzX8FBxi1QAAAAAElFTkSuQmCC',
  'base64',
);

test('une photo envoyée par WebSocket apparaît chez tout le salon', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  const karim = await openAs(ACCOUNTS.karim);
  await joinRoom(lea, ROOM);
  await joinRoom(karim, ROOM);
  await expect(members(lea)).toContainText('Karim');

  await lea
    .getByLabel('Photo à envoyer')
    .setInputFiles({ name: 'pique-nique.png', mimeType: 'image/png', buffer: PNG });

  const photo = messages(karim).getByRole('img', { name: 'Photo envoyée par Léa' }).last();
  await expect(photo).toBeVisible();
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(8);
  await expect(messages(lea).getByRole('img', { name: 'Photo envoyée par Léa' }).last()).toBeVisible();
});

test('un fichier qui n’est pas une image est refusé avec un motif', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  await joinRoom(lea, ROOM);

  await lea
    .getByLabel('Photo à envoyer')
    .setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect(lea.getByText('Format refusé : PNG, JPEG, WebP ou GIF uniquement.')).toBeVisible();
});

test('le serveur refuse un faux PNG même si le navigateur le laisse passer', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  await joinRoom(lea, ROOM);

  await lea
    .getByLabel('Photo à envoyer')
    .setInputFiles({
      name: 'faux.png',
      mimeType: 'image/png',
      buffer: Buffer.from('<svg onload="x"></svg>'),
    });
  await expect(lea.getByText('Format refusé : PNG, JPEG, WebP ou GIF uniquement.')).toBeVisible();
});
