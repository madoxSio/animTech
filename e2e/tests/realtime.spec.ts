import { type Page, expect } from '@playwright/test';
import { ACCOUNTS, enroll, joinRoom, say, test, unenroll } from './helpers';

const toast = (page: Page) => page.getByRole('status', { name: 'Nouvelle notification' });
const bell = (page: Page) => page.getByRole('button', { name: /^Notifications/ });

test('une annonce publiée arrive en direct dans le fil et en notification', async ({ openAs }) => {
  const title = `Rappel ${Date.now()}`;
  const samia = await openAs(ACCOUNTS.direction);
  const karim = await openAs(ACCOUNTS.karim);
  const lea = await openAs(ACCOUNTS.lea);
  await karim.getByRole('link', { name: 'Actus' }).click();
  await expect(karim.getByLabel('Actualités')).toBeVisible();

  await samia.getByRole('link', { name: 'Actus' }).click();
  await samia.getByLabel('Titre').fill(title);
  await samia.getByLabel('Texte').fill('Penser aux gourdes.');
  await samia.getByRole('button', { name: 'Publier' }).click();
  await expect(samia.getByText('Annonce publiée.')).toBeVisible();

  await expect(karim.getByLabel('Actualités').getByText(title)).toBeVisible();
  await expect(toast(lea)).toContainText(`Nouvelle annonce : ${title}`);
  await expect(bell(lea)).toHaveAccessibleName(/[1-9]\d* non lue/);
});

test('un message dans un de mes salons me notifie sur une autre page', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  const leaSecondTab = await lea.context().newPage();
  await leaSecondTab.goto('/news');
  await joinRoom(lea, 'Piscine');
  await lea.getByRole('link', { name: '← Activités' }).click();

  const karim = await openAs(ACCOUNTS.karim);
  await joinRoom(karim, 'Piscine');
  const text = `Bus à 8h45 ${Date.now()}`;
  await say(karim, text);

  await expect(toast(lea)).toContainText(`Karim dans Piscine : ${text}`);
  await expect(toast(leaSecondTab)).toContainText(text);

  await bell(lea).click();
  await expect(lea.getByRole('list', { name: 'Notifications' })).toContainText(text);
  await expect(bell(lea)).toHaveAccessibleName('Notifications, 0 non lue(s)');
  await expect(bell(leaSecondTab)).toHaveAccessibleName('Notifications, 0 non lue(s)');
});

test('le tableau de bord de la direction suit le salon en direct', async ({ openAs }) => {
  const samia = await openAs(ACCOUNTS.direction);
  await samia.getByRole('button', { name: 'Menu', exact: true }).click();
  await samia.getByRole('link', { name: 'Tableau de bord' }).click();
  const piscine = samia.getByRole('row', { name: 'Piscine' });
  const cell = (n: number) => piscine.getByRole('cell').nth(n);
  await expect(cell(2)).toHaveText('0');
  const messagesBefore = Number(await cell(3).textContent());

  const karim = await openAs(ACCOUNTS.karim);
  await expect(samia.getByLabel('Utilisateurs connectés')).toContainText('Karim');
  await joinRoom(karim, 'Piscine');
  await expect(cell(2)).toHaveText('1');

  await say(karim, 'Compteur');
  await expect(cell(3)).toHaveText(String(messagesBefore + 1));

  await expect(cell(1)).toHaveText('2/12');
  await enroll(karim, 'Aya');
  await expect(cell(1)).toHaveText('3/12');
  await unenroll(karim, 'Aya');
  await expect(cell(1)).toHaveText('2/12');

  await karim.close();
  await expect(cell(2)).toHaveText('0');
});

test('un animateur n’a accès ni au tableau de bord ni à la publication', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  await lea.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(lea.getByRole('navigation', { name: 'Toutes les pages' })).toBeVisible();
  await expect(lea.getByRole('link', { name: 'Tableau de bord' })).toHaveCount(0);
  await lea.goto('/dashboard');
  await expect(lea).toHaveURL(/\/activities$/);

  const res = await lea.request.post('/api/news', { data: { title: 'x', body: 'y' } });
  expect(res.status()).toBe(403);
  await lea.goto('/news');
  await expect(lea.getByRole('form', { name: 'Publier une annonce' })).toHaveCount(0);
});
