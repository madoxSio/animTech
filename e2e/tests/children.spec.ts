import { type Page, expect } from '@playwright/test';
import { ACCOUNTS, openFromMenu, test } from './helpers';

const list = (page: Page) => page.getByRole('list', { name: 'Jeunes', exact: true });
const section = (page: Page, name: string) => page.getByRole('region', { name });
const PDF = Buffer.from('%PDF-1.4\n% carnet de vaccination fictif\n');

async function openChild(page: Page, query: string, name: string): Promise<void> {
  await openFromMenu(page, 'Jeunes');
  await page.getByLabel('Chercher un jeune').fill(query);
  await list(page).getByRole('link', { name }).click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
}

test('un animateur cherche un jeune et voit son planning, sans les pièces jointes', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  await openChild(lea, 'BENALI', 'Lina Benali');
  await expect(lea.getByRole('list', { name: 'Activités à venir' })).toContainText('Sortie accrobranche');
  await expect(section(lea, 'Santé')).toBeVisible();
  await expect(section(lea, 'Pièces jointes')).toHaveCount(0);
  await expect(lea.getByRole('link', { name: 'Modifier la fiche' })).toHaveCount(0);
});

test('les filtres de la liste se combinent', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  await openFromMenu(lea, 'Jeunes');
  await expect(list(lea)).toContainText('Aya Diallo');
  await lea.getByRole('button', { name: 'Moins de 6 ans' }).click();
  await expect(list(lea)).not.toContainText('Aya Diallo');
  await lea.getByRole('button', { name: 'Sans inscription' }).click();
  await expect(list(lea)).toContainText('Ismaël Sissoko');
  await expect(list(lea)).not.toContainText('Nour Saïdi');
});

test('la direction crée une fiche, la modifie et gère les vaccins', async ({ openAs }) => {
  const samia = await openAs(ACCOUNTS.direction);
  const lastName = `Test${Date.now()}`;
  await openFromMenu(samia, 'Jeunes');
  await samia.getByRole('link', { name: 'Ajouter un jeune' }).click();

  const jeune = samia.getByRole('group', { name: 'Le jeune', exact: true });
  await jeune.getByLabel('Nom', { exact: true }).fill(lastName);
  await jeune.getByLabel('Prénom').fill('Camille');
  await jeune.getByLabel('Date de naissance').fill(`${new Date().getFullYear() - 10}-01-01`);
  const guardian = samia.getByRole('group', { name: 'Responsable légal 1' });
  await guardian.getByLabel('Nom', { exact: true }).fill(lastName);
  await samia.getByLabel('Allergies').fill('Arachides');
  await samia.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(samia.getByRole('alert').filter({ hasText: 'numéro de téléphone' })).toBeVisible();

  await guardian.getByLabel('Téléphone mobile').fill('06 00 00 00 00');
  await guardian.getByLabel('Adresse').fill('1 rue Fictive');
  await samia.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(samia.getByRole('heading', { name: `Camille ${lastName}` })).toBeVisible();
  await expect(section(samia, 'Santé')).toContainText('Arachides');
  await expect(samia.getByLabel('Dossier incomplet')).toContainText('Vaccins');

  const upload = samia.getByLabel('Ajouter : Vaccins (copie du carnet de santé)');
  await upload.setInputFiles({ name: 'faux.pdf', mimeType: 'application/pdf', buffer: Buffer.from('texte') });
  await expect(section(samia, 'Pièces jointes').getByRole('alert')).toContainText('Format refusé');
  await upload.setInputFiles({ name: 'vaccins é.pdf', mimeType: 'application/pdf', buffer: PDF });
  const file = section(samia, 'Pièces jointes').getByRole('link', { name: 'vaccins é.pdf' });
  await expect(file).toBeVisible();
  await expect(samia.getByLabel('Dossier incomplet')).not.toContainText('Vaccins');
  const url = (await file.getAttribute('href'))!;
  const download = await samia.request.get(url);
  expect(download.headers()['content-type']).toBe('application/pdf');
  expect(await download.body()).toEqual(PDF);

  const lea = await openAs(ACCOUNTS.lea);
  expect((await lea.request.get(url)).status()).toBe(403);
  await openChild(lea, lastName, `Camille ${lastName}`);
  await expect(section(lea, 'Santé')).toContainText('Arachides');
  await expect(section(lea, 'Responsables légaux')).toContainText('06 00 00 00 00');
  await expect(section(lea, 'Responsables légaux')).not.toContainText('rue Fictive');

  await samia.getByRole('button', { name: 'Supprimer vaccins é.pdf' }).click();
  await samia.getByRole('button', { name: 'Confirmer la suppression' }).click();
  await expect(file).toHaveCount(0);

  await samia.getByRole('link', { name: 'Modifier la fiche' }).click();
  await expect(samia.getByLabel('Allergies')).toHaveValue('Arachides');
  await samia.getByLabel('Allergies').fill('Aucune');
  await samia.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(section(samia, 'Santé')).toContainText('Aucune');
});

test('un animateur ne peut pas créer de fiche', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  await lea.goto('/children/new');
  await expect(lea).toHaveURL(/\/children$/);
  const child = { firstName: 'X', lastName: 'Y', birthDate: '2016-01-01' };
  expect((await lea.request.post('/api/children', { data: child })).ok()).toBe(false);
});

test('la réglementation donne les taux et leurs sources officielles', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  await openFromMenu(lea, 'Réglementation');
  const ratios = lea.getByRole('table', { name: "Taux d'encadrement" });
  await expect(ratios.getByRole('row', { name: 'Extrascolaire' })).toContainText('812');
  await expect(lea.getByRole('link', { name: /Code de l'action sociale/ }).first()).toHaveAttribute(
    'href',
    /^https:\/\/www\.legifrance\.gouv\.fr\//,
  );
});
