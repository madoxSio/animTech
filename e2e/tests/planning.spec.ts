import type { Locator, Page } from '@playwright/test';
import { ACCOUNTS, expect, test } from './helpers';

const DAY_MS = 24 * 60 * 60 * 1000;

// Une semaine libre à chaque lancement : la base garde les plannings des lancements précédents.
const farWeek = (offset: number) => {
  const start = Date.UTC(2030, 0, 7) + ((Math.floor(Date.now() / 1000) * 10 + offset) % 20_000) * 7 * DAY_MS;
  return new Date(start).toISOString().slice(0, 10);
};

const openPlanning = async (page: Page, view: string) => {
  await page.getByRole('link', { name: 'Planning', exact: true }).click();
  await page.getByLabel('Vues du planning').getByRole('link', { name: view }).click();
};

async function addSlot(page: Page, day: number, slot: { title: string; start: string; end: string }) {
  await page
    .getByRole('button', { name: /^Ajouter un créneau/ })
    .nth(day)
    .click();
  const form = page.getByRole('form', { name: 'Créneau' });
  await form.getByLabel('Activité').fill(slot.title);
  await form.getByLabel('Début').fill(slot.start);
  await form.getByLabel('Fin').fill(slot.end);
  await form.getByRole('button', { name: 'Enregistrer' }).click();
}

const planOf = (page: Page, name: string): Locator =>
  page.getByRole('listitem', { name: new RegExp(`^Planning de ${name}`) });

test('un planning est envoyé, renvoyé, corrigé, validé, puis visible de tous', async ({ openAs }) => {
  const week = farWeek(0);
  const karim = await openAs(ACCOUNTS.karim);
  const samia = await openAs(ACCOUNTS.direction);
  const lea = await openAs(ACCOUNTS.lea);
  await lea.goto(`/planning?week=${week}`);
  await samia.goto(`/planning/team?week=${week}`);
  await expect(samia.getByText('Karim n’a pas encore envoyé de planning.')).toBeVisible();

  await karim.goto(`/planning/mine?week=${week}`);
  await expect(karim.getByRole('button', { name: 'Envoyer à la direction' })).toBeDisabled();
  await addSlot(karim, 0, { title: 'Parcours vélo', start: '10:00', end: '11:30' });
  await expect(karim.getByText('Parcours vélo')).toBeVisible();

  await addSlot(karim, 0, { title: 'Chevauchement', start: '11:00', end: '12:00' });
  await expect(karim.getByRole('alert').getByText('chevauche')).toBeVisible();
  await karim.keyboard.press('Escape');
  await karim.getByRole('button', { name: 'Envoyer à la direction' }).click();
  await expect(karim.getByText('En attente de validation')).toBeVisible();
  await expect(karim.getByRole('button', { name: /^Ajouter un créneau/ })).toHaveCount(0);

  await test.step('la direction le reçoit en direct et demande une modification', async () => {
    await expect(planOf(samia, 'Karim')).toContainText('Parcours vélo');
    await expect(samia.getByLabel('Nouvelle notification')).toContainText('Karim a envoyé son planning');
    await planOf(samia, 'Karim').getByRole('button', { name: 'Demander une modification' }).click();
    await samia.getByLabel('Que faut-il modifier ?').fill('Ajoute un repli en cas de pluie');
    await samia.getByRole('button', { name: 'Renvoyer à Karim' }).click();
  });

  await test.step('l’animateur corrige et renvoie', async () => {
    await expect(karim.getByText('Ajoute un repli en cas de pluie').first()).toBeVisible();
    await addSlot(karim, 1, { title: 'Repli au gymnase', start: '14:00', end: '15:00' });
    await expect(karim.getByText('Repli au gymnase')).toBeVisible();
    await karim.getByRole('button', { name: 'Envoyer à la direction' }).click();
    await expect(karim.getByText('En attente de validation')).toBeVisible();
  });

  await test.step('la direction modifie un créneau, puis valide', async () => {
    await planOf(samia, 'Karim')
      .getByRole('button', { name: /Parcours vélo/ })
      .click();
    const form = samia.getByRole('form', { name: 'Créneau' });
    await form.getByLabel('Activité').fill('Parcours vélo et trottinette');
    await form.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(karim.getByText('Parcours vélo et trottinette')).toBeVisible();

    await expect(lea.getByText('Parcours vélo')).toHaveCount(0);
    await planOf(samia, 'Karim').getByRole('button', { name: 'Valider' }).click();
  });

  await expect(karim.getByText('Validé : tes créneaux')).toBeVisible();
  await expect(lea.getByText('Parcours vélo et trottinette')).toBeVisible();

  await test.step('les filtres de la semaine', async () => {
    await lea.getByLabel('Filtrer par jour').selectOption('1');
    await expect(lea.getByText('Repli au gymnase')).toBeVisible();
    await expect(lea.getByText('Parcours vélo et trottinette')).toHaveCount(0);
  });
});

test('le prévu n’est visible que par la direction', async ({ openAs }) => {
  const week = farWeek(1);
  const lea = await openAs(ACCOUNTS.lea);
  await lea.goto(`/planning/mine?week=${week}`);
  await addSlot(lea, 2, { title: 'Atelier origami', start: '10:00', end: '11:00' });
  await expect(lea.getByText('Atelier origami')).toBeVisible();
  await lea.getByRole('button', { name: 'Envoyer à la direction' }).click();
  await expect(lea.getByText('En attente de validation')).toBeVisible();

  const samia = await openAs(ACCOUNTS.direction);
  await samia.goto(`/planning?week=${week}`);
  await expect(samia.getByText('Atelier origami')).toHaveCount(0);
  await samia.getByRole('button', { name: 'Prévu', exact: true }).click();
  await expect(samia.getByText('Atelier origami')).toBeVisible();

  await lea.goto(`/planning?week=${week}`);
  await expect(lea.getByRole('button', { name: 'Prévu', exact: true })).toHaveCount(0);
  await expect(lea.getByText('Atelier origami')).toHaveCount(0);
});

test('chacun a ses vues du planning', async ({ openAs }) => {
  const karim = await openAs(ACCOUNTS.karim);
  await openPlanning(karim, 'Mon planning');
  await expect(karim).toHaveURL(/\/planning\/mine/);
  await karim.goto('/planning/team');
  await expect(karim).toHaveURL(/\/planning\?week=/);

  const samia = await openAs(ACCOUNTS.direction);
  await openPlanning(samia, 'À valider');
  await expect(planOf(samia, 'Karim').first()).toBeVisible();
});
