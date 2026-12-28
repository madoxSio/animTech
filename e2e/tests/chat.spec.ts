import { expect } from '@playwright/test';
import { ACCOUNTS, joinRoom, members, messages, say, test } from './helpers';

const ROOM = 'Sortie accrobranche';

test('deux animateurs se voient et discutent en direct', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  const karim = await openAs(ACCOUNTS.karim);
  await joinRoom(lea, ROOM);
  await joinRoom(karim, ROOM);

  await expect(members(lea)).toContainText('Karim');
  await expect(members(karim)).toContainText('Léa');

  const text = `RDV 8h devant le bus ${Date.now()}`;
  await say(lea, text);
  await expect(messages(karim)).toContainText(text);
  await expect(messages(lea)).toContainText(text);
});

test('un message vide est refusé avec un motif', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  await joinRoom(lea, ROOM);
  await say(lea, '   ');
  await expect(lea.getByText('Le message est vide.')).toBeVisible();
});

test("la présence suit les départs, mais pas la fermeture d'un onglet sur deux", async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  const karim = await openAs(ACCOUNTS.karim);
  await joinRoom(lea, ROOM);
  await joinRoom(karim, ROOM);
  await expect(members(lea)).toContainText('Karim');

  const karimSecondTab = await karim.context().newPage();
  await karimSecondTab.goto('/activities');
  await joinRoom(karimSecondTab, ROOM);
  await karimSecondTab.close();
  await lea.waitForTimeout(500);
  await expect(members(lea)).toContainText('Karim');

  await karim.getByRole('link', { name: '← Activités' }).click();
  await expect(members(lea)).not.toContainText('Karim');
});

test("l'historique est conservé après un rechargement", async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  await joinRoom(lea, ROOM);
  const text = `Historique ${Date.now()}`;
  await say(lea, text);
  await expect(messages(lea)).toContainText(text);
  await lea.reload();
  await expect(messages(lea)).toContainText(text);
});
