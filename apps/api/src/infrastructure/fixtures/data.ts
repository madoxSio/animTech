import { type ChildRecord, EMPTY_RECORD } from '../../domain/child/child-record.js';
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

export const children: { firstName: string; lastName: string; birthDate: string }[] = (
  [
    ['Lina', 'Benali', 10, 120],
    ['Noah', 'Martin', 11, 60],
    ['Aya', 'Diallo', 9, 200],
    ['Adam', 'Cherif', 12, 30],
    ['Jade', 'Moreau', 10, 300],
    ['Rayan', 'Haddad', 13, 90],
    ['Inaya', 'Traoré', 8, 150],
    ['Yanis', 'Belkacem', 11, 250],
    ['Sofia', 'Ferreira', 9, 40],
    ['Ilyes', 'Mansouri', 12, 180],
    ['Maëlys', 'Petit', 10, 10],
    ['Sacha', 'Lambert', 13, 220],
    ['Nour', 'Saïdi', 4, 100],
    ['Tom', 'Girard', 4, 200],
    ['Lou', 'Fontaine', 3, 150],
    ['Mia', 'Rodrigues', 4, 30],
    ['Léo', 'Dubois', 5, 60],
    ['Zoé', 'Mercier', 3, 280],
    ['Eden', 'Cohen', 5, 120],
    ['Lyam', 'Koné', 4, 310],
    ['Ismaël', 'Sissoko', 5, 20],
  ] as const
).map(([firstName, lastName, years, extraDays]) => ({
  firstName,
  lastName,
  birthDate: bornYearsAgo(years, extraDays),
}));

const guardian = (firstName: string, lastName: string, mobilePhone: string) => ({
  firstName,
  lastName,
  mobilePhone,
  homePhone: '',
  email: `${firstName.toLowerCase()}@exemple.test`,
  address: '1 rue des Exemples',
  postalCode: '93600',
  city: 'Aulnay-sous-Bois',
});

export const childRecords: Record<string, ChildRecord> = {
  Lina: {
    ...EMPTY_RECORD,
    sex: 'F',
    school: 'École fictive',
    schoolClass: 'CM2',
    guardians: [guardian('Nadia', 'Benali', '06 00 00 00 01')],
    pickupPersons: [
      { lastName: 'Benali', firstName: 'Omar', phone: '06 00 00 00 02', relationship: 'Grand-père' },
    ],
    health: {
      ...EMPTY_RECORD.health,
      allergies: 'Arachides',
      instructions: 'Trousse d’urgence dans le sac, appeler le 15 en cas de réaction.',
      hasCarePlan: true,
    },
    permissions: { leavesAlone: false, photos: true, emergencyCare: true },
  },
  Noah: {
    ...EMPTY_RECORD,
    sex: 'M',
    guardians: [guardian('Claire', 'Martin', '06 00 00 00 03')],
    health: { ...EMPTY_RECORD.health, allergies: 'Aucune', diet: 'Sans viande' },
    permissions: { leavesAlone: true, photos: false, emergencyCare: true },
  },
};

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

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 60 * 60 * 1000);

export const infirmaryInfo = {
  structureName: 'Accueil de loisirs Les Tilleuls (fictif)',
  manager: 'Samia',
  deputy: 'Léa',
  careTeam: 'Toute l’équipe',
  kitLocation: 'Salle d’activités, placard du haut',
};

export const careRecords = () => [
  {
    child: 'Jade',
    author: 'Karim',
    occurredAt: hoursAgo(2),
    circumstances: 'Chute en courant dans la cour, coup au front.',
    care: 'Poche de froid 10 minutes, enfant gardée au calme sous surveillance.',
    alert: true,
    followUps: [{ author: 'Karim', kind: 'samu_called', text: 'Avis médical : surveillance sur place.' }],
  },
  {
    child: 'Noah',
    author: 'Léa',
    occurredAt: hoursAgo(5),
    circumstances: 'Genou éraflé pendant le match.',
    care: 'Lavage à l’eau et au savon, pansement.',
    alert: false,
    followUps: [],
  },
  {
    child: 'Sofia',
    author: 'Léa',
    occurredAt: hoursAgo(24 * 6),
    circumstances: 'Saignement de nez spontané pendant le goûter.',
    care: 'Assise, tête penchée en avant, narines pincées 10 minutes. Arrêt du saignement.',
    alert: false,
    followUps: [{ author: 'Léa', kind: 'family_informed', text: 'Dit à la famille au départ du soir.' }],
  },
];
