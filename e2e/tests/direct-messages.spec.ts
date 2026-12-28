import { type Page, expect } from '@playwright/test';
import { ACCOUNTS, say, test } from './helpers';

const inbox = (page: Page, unread: number) =>
  page.getByRole('link', { name: `Messages privés, ${unread} non lu(s)` });
const thread = (page: Page) => page.getByRole('list', { name: 'Messages privés' });

async function openConversation(page: Page, name: string) {
  await page.getByRole('link', { name: /^Messages privés/ }).click();
  await page.getByLabel('Contacts').getByRole('link', { name }).click();
  await expect(page.getByRole('heading', { name: `Conversation avec ${name}` })).toBeVisible();
}

test('un message privé arrive sur tous les onglets et la lecture se synchronise', async ({ openAs }) => {
  const stamp = Date.now();
  const karim = await openAs(ACCOUNTS.karim);
  const leaTab1 = await openAs(ACCOUNTS.lea);
  await openConversation(leaTab1, 'Karim');
  await leaTab1.goto('/activities');
  const leaTab2 = await leaTab1.context().newPage();
  await leaTab2.goto('/activities');
  await expect(inbox(leaTab1, 0)).toBeVisible();
  await expect(inbox(leaTab2, 0)).toBeVisible();

  await openConversation(karim, 'Léa');
  await say(karim, `Salut Léa ${stamp}`);

  await expect(inbox(leaTab1, 1)).toBeVisible();
  await expect(inbox(leaTab2, 1)).toBeVisible();
  await expect(leaTab1.getByRole('status', { name: 'Nouveau message privé' })).toContainText(
    `Karim : Salut Léa ${stamp}`,
  );

  await openConversation(leaTab1, 'Karim');
  await expect(thread(leaTab1)).toContainText(`Salut Léa ${stamp}`);
  await expect(inbox(leaTab2, 0)).toBeVisible();

  await openConversation(leaTab2, 'Karim');
  await say(leaTab1, `Coucou Karim ${stamp}`);
  await expect(thread(karim)).toContainText(`Coucou Karim ${stamp}`);
  await expect(thread(leaTab2)).toContainText(`Coucou Karim ${stamp}`);
});

test('les messages privés restent privés', async ({ openAs }) => {
  const stamp = Date.now();
  const karim = await openAs(ACCOUNTS.karim);
  const samia = await openAs(ACCOUNTS.direction);
  await openConversation(karim, 'Léa');
  await say(karim, `Entre nous ${stamp}`);
  await expect(thread(karim)).toContainText(`Entre nous ${stamp}`);

  await openConversation(samia, 'Karim');
  await expect(thread(samia)).not.toContainText(`Entre nous ${stamp}`);
  await expect(inbox(samia, 0)).toBeVisible();
});
