import { type Page, expect } from '@playwright/test';
import { ACCOUNTS, test } from './helpers';

const row = (page: Page, text: string) => page.getByRole('row').filter({ hasText: text });
const openInfirmary = async (page: Page) => {
  await page.goto('/infirmary');
  await expect(page.getByRole('heading', { name: 'Infirmerie' })).toBeVisible();
};

async function fillCare(page: Page, firstName: string, care: string) {
  await page.getByRole('button', { name: 'Noter un soin' }).click();
  const select = page.getByLabel('Jeune', { exact: true });
  const value = await select.locator('option', { hasText: firstName }).first().getAttribute('value');
  await select.selectOption(value!);
  await page.getByLabel('Ce qui s’est passé').fill('Coup à la tête pendant un jeu.');
  await page.getByLabel('Soins prodigués').fill(care);
}

test('un signe d’alerte prévient la direction et reste à faire jusqu’aux appels', async ({ openAs }) => {
  const care = `Poche de froid ${Date.now()}`;
  const samia = await openAs(ACCOUNTS.direction);
  await openInfirmary(samia);
  const lea = await openAs(ACCOUNTS.lea);
  await openInfirmary(lea);

  await fillCare(lea, 'Aya', care);
  await lea.getByLabel(/^Coup à la tête/).check();
  await lea.getByLabel('SAMU appelé').check();
  await lea.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(samia.getByRole('status', { name: 'Nouvelle notification' })).toContainText(
    'Urgent, infirmerie',
  );
  const seen = row(samia, care);
  await expect(seen).toContainText('À prévenir');
  await expect(seen).toContainText('Oui');

  await row(lea, care)
    .getByRole('button', { name: /^Suivi/ })
    .click();
  await lea.getByRole('button', { name: 'Ajouter' }).click();
  await expect(seen).not.toContainText('À prévenir');
});

test('un médicament sans PAI ni ordonnance est refusé', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  await openInfirmary(lea);
  await fillCare(lea, 'Lina', 'Essai');
  await lea.getByLabel('Médicament donné').check();
  await lea.getByLabel('Nom et dose du médicament').fill('Sirop');
  await lea.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(lea.getByRole('form', { name: 'Noter un soin' }).getByRole('alert')).toContainText(
    'Aucun médicament sans PAI',
  );
});

test('un animateur ne voit pas les anciens soins des autres, la direction les filtre', async ({ openAs }) => {
  const old = 'narines pincées';
  const karim = await openAs(ACCOUNTS.karim);
  await openInfirmary(karim);
  await expect(row(karim, 'Poche de froid 10 minutes')).toBeVisible();
  await expect(row(karim, old)).toHaveCount(0);
  await expect(karim.getByRole('button', { name: 'Modifier' })).toHaveCount(0);
  const res = await karim.request.put('/api/infirmary/info', {
    data: { structureName: 'x', manager: '', deputy: '', careTeam: '', kitLocation: '' },
  });
  expect(res.status()).toBe(403);

  const samia = await openAs(ACCOUNTS.direction);
  await openInfirmary(samia);
  await expect(row(samia, old)).toBeVisible();
  await samia.getByLabel('Rechercher un jeune').fill('sofia');
  await expect(row(samia, old)).toBeVisible();
  await expect(row(samia, 'Poche de froid 10 minutes')).toHaveCount(0);
});

test('la fiche réflexe « Choc à la tête » est accessible depuis le menu', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  await lea.getByRole('button', { name: 'Menu', exact: true }).click();
  await lea.getByRole('link', { name: 'Fiches réflexes' }).click();
  const guide = lea.getByRole('article', { name: 'Choc à la tête' });
  await expect(guide.getByRole('listitem')).toHaveCount(4);
  await expect(guide.getByRole('link', { name: 'Appeler le 15' })).toHaveAttribute('href', 'tel:15');
});
