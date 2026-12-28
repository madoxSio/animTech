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
