import { expect } from '@playwright/test';
import { ACCOUNTS, joinRoom, members, test } from './helpers';

const ROOM = 'Sortie accrobranche';

test('la direction exclut un animateur du salon, puis le réintègre', async ({ openAs }) => {
  const samia = await openAs(ACCOUNTS.direction);
  const karim = await openAs(ACCOUNTS.karim);
  await joinRoom(samia, ROOM);
  await joinRoom(karim, ROOM);
  await expect(members(samia)).toContainText('Karim');

  const unban = samia.getByRole('button', { name: 'Réintégrer Karim' });
  try {
    await samia.getByRole('button', { name: 'Exclure Karim' }).click();
    await samia.getByLabel('Motif').fill('Hors sujet');
    await samia.getByRole('button', { name: 'Confirmer' }).click();

    await expect(karim.getByText("Samia t'a exclu(e) de ce salon : Hors sujet")).toBeVisible();
    await expect(karim.getByLabel('Message', { exact: true })).toHaveCount(0);
    await expect(karim.getByRole('status', { name: 'Nouvelle notification' })).toContainText(
      `Samia t'a exclu(e) de ${ROOM} : Hors sujet`,
    );
    await expect(members(samia)).not.toContainText('Karim');
    await expect(samia.getByLabel('Exclus')).toContainText('Karim');

    await karim.reload();
    await expect(karim.getByText('Tu as été exclu(e) de ce salon par la direction.')).toBeVisible();
  } finally {
    if (await unban.isVisible()) await unban.click();
  }

  await expect(samia.getByLabel('Exclus')).toHaveCount(0);
  await karim.reload();
  await expect(members(samia)).toContainText('Karim');
});

test("un animateur ne voit pas les boutons d'exclusion", async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  const karim = await openAs(ACCOUNTS.karim);
  await joinRoom(lea, ROOM);
  await joinRoom(karim, ROOM);
  await expect(members(lea)).toContainText('Karim');
  await expect(lea.getByRole('button', { name: /^Exclure/ })).toHaveCount(0);
});
