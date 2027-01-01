import { expect, test } from '@playwright/test';
import { ACCOUNTS, login } from './helpers';

test('la liste des activités est rendue côté serveur', async ({ page }) => {
  await login(page, ACCOUNTS.lea);
  const html = await (await page.request.get('/activities')).text();
  expect(html).toContain('Sortie accrobranche');
});

test('un salon inconnu affiche une 404', async ({ page }) => {
  await login(page, ACCOUNTS.lea);
  const res = await page.goto('/activities/00000000-0000-0000-0000-000000000000');
  expect(res?.status()).toBe(404);
});

test('les activités se filtrent par jour, par état et par nom', async ({ page }) => {
  await login(page, ACCOUNTS.lea);
  const list = page.getByRole('list', { name: 'Activités' });
  const piscine = list.getByRole('link', { name: /Piscine/ });
  const cinema = list.getByRole('link', { name: /Sortie cinéma/ });

  const days = page.getByRole('group', { name: 'Filtrer par jour' }).getByRole('button');
  await expect(days).toHaveCount(5);
  await days.nth(3).click();
  await expect(piscine).toBeVisible();
  await expect(cinema).toHaveCount(0);

  await days.first().click();
  await page.getByLabel('Filtrer par état').selectOption('closed');
  await expect(cinema).toBeVisible();
  await expect(piscine).toHaveCount(0);

  await page.getByLabel('Filtrer par état').selectOption('all');
  await page.getByLabel('Chercher une activité').fill('cinema');
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(cinema).toBeVisible();
});
