import type { Role } from '../../domain/user/user.js';

export const TEST_PASSWORDS = {
  direction: 'Direction123!',
  animateur: 'Animateur123!',
} as const satisfies Record<Role, string>;

export const users: { email: string; displayName: string; role: Role }[] = [
  { email: 'direction@animtech.test', displayName: 'Samia (direction)', role: 'direction' },
  { email: 'lea@animtech.test', displayName: 'Léa', role: 'animateur' },
  { email: 'karim@animtech.test', displayName: 'Karim', role: 'animateur' },
  { email: 'ines@animtech.test', displayName: 'Inès', role: 'animateur' },
];

export const children: { firstName: string; birthDate: string }[] = [
  ['Lina', '2016-04-12'],
  ['Noah', '2015-09-03'],
  ['Aya', '2017-01-25'],
  ['Adam', '2014-11-30'],
  ['Jade', '2016-07-08'],
  ['Rayan', '2013-05-19'],
  ['Inaya', '2018-02-14'],
  ['Yanis', '2015-12-01'],
  ['Sofia', '2017-06-22'],
  ['Ilyes', '2014-03-09'],
  ['Maëlys', '2016-10-17'],
  ['Sacha', '2013-08-28'],
  ['Nour', '2021-03-05'],
  ['Tom', '2021-07-21'],
  ['Lou', '2022-01-11'],
  ['Ismaël', '2021-11-02'],
].map(([firstName, birthDate]) => ({ firstName: firstName!, birthDate: birthDate! }));

const DAY = 24 * 60 * 60 * 1000;

function at(daysFromNow: number, hour: number): Date {
  const d = new Date(Date.now() + daysFromNow * DAY);
  d.setUTCHours(hour, 0, 0, 0);
  return d;
}

export const activities = () => [
  {
    title: 'Sortie accrobranche',
    startsAt: at(3, 8),
    endsAt: at(3, 16),
    capacity: 24,
    staffCount: 2,
    status: 'open' as const,
    enrolled: ['Lina', 'Noah', 'Adam', 'Rayan', 'Yanis'],
  },
  {
    title: 'Piscine',
    startsAt: at(3, 9),
    endsAt: at(3, 11),
    capacity: 12,
    staffCount: 1,
    status: 'open' as const,
    enrolled: ['Jade', 'Sofia'],
  },
  {
    title: 'Atelier cuisine',
    startsAt: at(1, 13),
    endsAt: at(1, 15),
    capacity: 6,
    staffCount: 1,
    status: 'open' as const,
    enrolled: ['Aya', 'Inaya', 'Ilyes', 'Maëlys', 'Sacha'],
  },
  {
    title: 'Éveil musical (3-5 ans)',
    startsAt: at(2, 9),
    endsAt: at(2, 10),
    capacity: 10,
    staffCount: 1,
    status: 'open' as const,
    enrolled: ['Nour', 'Tom', 'Lou'],
  },
  {
    title: 'Sortie cinéma',
    startsAt: at(5, 13),
    endsAt: at(5, 17),
    capacity: 16,
    staffCount: 2,
    status: 'closed' as const,
    enrolled: ['Noah', 'Lina'],
  },
];
