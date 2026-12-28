import { expect } from '@playwright/test';
import { ACCOUNTS, cuttableSocket, joinRoom, members, messages, say, test } from './helpers';

const ROOM = 'Sortie accrobranche';

test("l'indicateur « en train d'écrire » apparaît puis disparaît à l'envoi", async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  const karim = await openAs(ACCOUNTS.karim);
  await joinRoom(lea, ROOM);
  await joinRoom(karim, ROOM);
  await expect(members(lea)).toContainText('Karim');

  await karim.getByLabel('Message', { exact: true }).pressSequentially('On part à 14h', { delay: 30 });
  await expect(lea.getByTestId('typing')).toHaveText('Karim est en train d’écrire…');
  await expect(karim.getByTestId('typing')).toHaveText('');

  await karim.getByRole('button', { name: 'Envoyer', exact: true }).click();
  await expect(messages(lea)).toContainText('On part à 14h');
  await expect(lea.getByTestId('typing')).toHaveText('');
});

test('après une coupure réseau, les messages manqués sont rattrapés', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  const karim = await openAs(ACCOUNTS.karim);
  const network = await cuttableSocket(karim);
  await joinRoom(lea, ROOM);
  await joinRoom(karim, ROOM);
  await expect(members(lea)).toContainText('Karim');

  const stamp = Date.now();
  await network.cut();
  await expect(karim.getByText('Connexion perdue. Reconnexion automatique en cours…')).toBeVisible();
  await expect(karim.getByRole('button', { name: 'Envoyer', exact: true })).toBeDisabled();
  await expect(members(lea)).not.toContainText('Karim');

  for (const n of [1, 2]) {
    await say(lea, `Manqué ${n} ${stamp}`);
    await expect(messages(lea)).toContainText(`Manqué ${n} ${stamp}`);
  }

  network.restore();
  await expect(karim.getByText('Reconnecté : 2 messages rattrapés.')).toBeVisible({ timeout: 15_000 });
  await expect(messages(karim)).toContainText(`Manqué 1 ${stamp}`);
  await expect(messages(karim)).toContainText(`Manqué 2 ${stamp}`);
  await expect(members(lea)).toContainText('Karim');
});

test('le mode « Hors ligne » du navigateur coupe puis rétablit la connexion', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  const karim = await openAs(ACCOUNTS.karim);
  await joinRoom(lea, ROOM);
  await joinRoom(karim, ROOM);
  await expect(members(lea)).toContainText('Karim');

  await karim.context().setOffline(true);
  await expect(karim.getByText('Connexion perdue. Reconnexion automatique en cours…')).toBeVisible();
  await expect(members(lea)).not.toContainText('Karim');

  await karim.context().setOffline(false);
  await expect(members(lea)).toContainText('Karim', { timeout: 15_000 });
  await expect(karim.getByText(/^Reconnecté/)).toBeVisible();
});
