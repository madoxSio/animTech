import { expect } from '@playwright/test';
import {
  ACCOUNTS,
  chooseChild,
  confirmation,
  enroll,
  enrolled,
  joinRoom,
  panel,
  places,
  refusal,
  test,
  unenroll,
} from './helpers';

test('une inscription validée est vue en direct par tout le salon', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  const karim = await openAs(ACCOUNTS.karim);
  await joinRoom(lea, 'Piscine');
  await joinRoom(karim, 'Piscine');
  await expect(places(karim)).toContainText('10 place(s) sur 12');

  await enroll(lea, 'Aya');

  await expect(confirmation(lea)).toHaveText('Aya est inscrit(e).');
  await expect(enrolled(karim)).toContainText('Aya');
  await expect(places(karim)).toContainText('9 place(s) sur 12');
  await expect(karim.getByLabel('Dernière action')).toHaveText('Léa a inscrit Aya.');

  await unenroll(karim, 'Aya');
  await expect(places(lea)).toContainText('10 place(s) sur 12');
});

test('le serveur refuse un conflit de créneau avec un motif', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  await joinRoom(lea, 'Piscine');
  await enroll(lea, 'Lina');
  await expect(refusal(lea)).toHaveText('Ce jeune est déjà inscrit sur une activité au même moment.');
  await expect(enrolled(lea)).not.toContainText('Lina');
});

test("le serveur refuse quand le taux d'encadrement est dépassé", async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  await joinRoom(lea, 'Éveil musical (3-5 ans)');
  await enroll(lea, 'Ismaël');
  await expect(refusal(lea)).toContainText("Taux d'encadrement dépassé");
});

test('une activité close ne propose pas de formulaire', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  await joinRoom(lea, 'Sortie cinéma');
  await expect(panel(lea)).toContainText('Close');
  await expect(lea.getByLabel('Jeune à inscrire')).toHaveCount(0);
});

test('deux animateurs visent la dernière place : un seul l’obtient', async ({ openAs }) => {
  const lea = await openAs(ACCOUNTS.lea);
  const karim = await openAs(ACCOUNTS.karim);
  await joinRoom(lea, 'Atelier cuisine');
  await joinRoom(karim, 'Atelier cuisine');
  await expect(places(lea)).toContainText('1 place(s) sur 6');

  await chooseChild(lea, 'Noah');
  await chooseChild(karim, 'Adam');
  await Promise.all([
    lea.getByRole('button', { name: 'Inscrire', exact: true }).click(),
    karim.getByRole('button', { name: 'Inscrire', exact: true }).click(),
  ]);

  const outcomes = await Promise.all(
    [lea, karim].map(async (page) => {
      await expect(confirmation(page).or(refusal(page))).toBeVisible();
      return (await refusal(page).count()) > 0 ? 'refus' : 'inscrit';
    }),
  );
  expect([...outcomes].sort()).toEqual(['inscrit', 'refus']);
  const [winner, loser] = outcomes[0] === 'inscrit' ? [lea, karim] : [karim, lea];
  await expect(refusal(loser)).toHaveText('Complet : plus aucune place.');
  await expect(places(lea)).toContainText('0 place(s) sur 6');
  await expect(places(karim)).toContainText('0 place(s) sur 6');

  await unenroll(winner, winner === lea ? 'Noah' : 'Adam');
});
