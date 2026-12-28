import type { Role } from '../../domain/user/user.js';

export const TEST_PASSWORDS = {
  direction: 'Direction123!',
  animateur: 'Animateur123!',
} as const satisfies Record<Role, string>;

export const users: { email: string; displayName: string; role: Role }[] = [
  { email: 'direction@animtech.test', displayName: 'Samia', role: 'direction' },
  { email: 'lea@animtech.test', displayName: 'Léa', role: 'animateur' },
  { email: 'karim@animtech.test', displayName: 'Karim', role: 'animateur' },
  { email: 'ines@animtech.test', displayName: 'Inès', role: 'animateur' },
];

const DAY = 24 * 60 * 60 * 1000;
const YEAR = 365.25 * DAY;

const bornYearsAgo = (years: number, extraDays: number) =>
  new Date(Date.now() - years * YEAR - extraDays * DAY).toISOString().slice(0, 10);

export const children: { firstName: string; birthDate: string }[] = (
  [
    ['Lina', 10, 120],
    ['Noah', 11, 60],
    ['Aya', 9, 200],
    ['Adam', 12, 30],
    ['Jade', 10, 300],
    ['Rayan', 13, 90],
    ['Inaya', 8, 150],
    ['Yanis', 11, 250],
    ['Sofia', 9, 40],
    ['Ilyes', 12, 180],
    ['Maëlys', 10, 10],
    ['Sacha', 13, 220],
    ['Nour', 4, 100],
    ['Tom', 4, 200],
    ['Lou', 3, 150],
    ['Mia', 4, 30],
    ['Léo', 5, 60],
    ['Zoé', 3, 280],
    ['Eden', 5, 120],
    ['Lyam', 4, 310],
    ['Ismaël', 5, 20],
  ] as const
).map(([firstName, years, extraDays]) => ({ firstName, birthDate: bornYearsAgo(years, extraDays) }));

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
    enrolled: ['Nour', 'Tom', 'Lou', 'Mia', 'Léo', 'Zoé', 'Eden', 'Lyam'],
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

export const news = () => [
  {
    title: 'Planning de la semaine',
    body: 'Le planning des activités est en ligne. Pensez à inscrire vos groupes avant jeudi.',
    publishedAt: new Date(Date.now() - 2 * DAY),
  },
  {
    title: 'Réunion d’équipe vendredi 17h',
    body: 'Bilan de la semaine et préparation de la sortie accrobranche. Salle du conseil.',
    publishedAt: new Date(Date.now() - DAY),
  },
];
