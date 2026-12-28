import { expect, test } from '@playwright/test';
import { ACCOUNTS, login } from './helpers';

test('un visiteur non connecté est renvoyé vers la connexion', async ({ page }) => {
  await page.goto('/activities');
  await expect(page).toHaveURL(/\/login$/);
});

test('un mauvais mot de passe est refusé', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(ACCOUNTS.lea.email);
  await page.getByLabel('Mot de passe').fill('mauvais');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByText('Identifiants invalides')).toBeVisible();
});

for (const [name, account] of Object.entries(ACCOUNTS)) {
  test(`le compte de test ${name} se connecte puis se déconnecte`, async ({ page }) => {
    await login(page, account);
    await expect(page.getByRole('heading', { name: 'Activités' })).toBeVisible();
    await page.getByRole('button', { name: 'Mon compte' }).click();
    await page.getByRole('menuitem', { name: 'Déconnexion' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });
}
