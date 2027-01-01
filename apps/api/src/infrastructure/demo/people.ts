import { type ChildRecord, EMPTY_RECORD, type Guardian } from '../../domain/child/child-record.js';
import type { DocumentKind } from '../../domain/child/child-document.js';

/** Collègues fictifs : ils remplissent les plannings, personne ne peut se connecter avec. */
export const extraStaff = [
  { email: 'mehdi@animtech.test', displayName: 'Mehdi' },
  { email: 'chloe@animtech.test', displayName: 'Chloé' },
  { email: 'awa@animtech.test', displayName: 'Awa' },
];

export const DIRECTION = 'Samia';

type Sex = 'F' | 'M';
type Family = readonly [firstName: string, lastName: string, sex: Sex, parents: readonly string[]];
type NewChild = readonly [...Family, age: number, extraDays: number];

const registered: readonly Family[] = [
  ['Lina', 'Benali', 'F', ['Nadia', 'Farid']],
  ['Noah', 'Martin', 'M', ['Claire']],
  ['Aya', 'Diallo', 'F', ['Fatou', 'Ibrahima']],
  ['Adam', 'Cherif', 'M', ['Leïla']],
  ['Jade', 'Moreau', 'F', ['Sophie', 'Julien']],
  ['Rayan', 'Haddad', 'M', ['Samira', 'Walid']],
  ['Inaya', 'Traoré', 'F', ['Mariam']],
  ['Yanis', 'Belkacem', 'M', ['Karima', 'Sofiane']],
  ['Sofia', 'Ferreira', 'F', ['Ana', 'Paulo']],
  ['Ilyes', 'Mansouri', 'M', ['Hanane']],
  ['Maëlys', 'Petit', 'F', ['Aurélie', 'Thomas']],
  ['Sacha', 'Lambert', 'M', ['Élodie']],
  ['Nour', 'Saïdi', 'F', ['Yasmina', 'Nabil']],
  ['Tom', 'Girard', 'M', ['Céline', 'Marc']],
  ['Lou', 'Fontaine', 'F', ['Marion']],
  ['Mia', 'Rodrigues', 'F', ['Teresa', 'Miguel']],
  ['Léo', 'Dubois', 'M', ['Pauline', 'Romain']],
  ['Zoé', 'Mercier', 'F', ['Laura']],
  ['Eden', 'Cohen', 'M', ['Sarah', 'David']],
  ['Lyam', 'Koné', 'M', ['Aminata']],
  ['Ismaël', 'Sissoko', 'M', ['Kadiatou', 'Moussa']],
];

export const newChildren: readonly NewChild[] = [
  ['Anaïs', 'Benali', 'F', ['Nadia', 'Farid'], 7, 45],
  ['Mamadou', 'Diallo', 'M', ['Fatou', 'Ibrahima'], 14, 80],
  ['Hugo', 'Moreau', 'M', ['Sophie', 'Julien'], 6, 210],
  ['Kenza', 'Haddad', 'F', ['Samira', 'Walid'], 9, 330],
  ['Clara', 'Ferreira', 'F', ['Ana', 'Paulo'], 5, 95],
  ['Louise', 'Petit', 'F', ['Aurélie', 'Thomas'], 7, 160],
  ['Bilal', 'Ouali', 'M', ['Souad'], 12, 70],
  ['Chiara', 'Rossi', 'F', ['Giulia', 'Marco'], 8, 25],
  ['Dylan', 'Lefèvre', 'M', ['Sandrine'], 15, 140],
  ['Emma', 'Nguyen', 'F', ['Linh', 'Minh'], 10, 215],
  ['Ethan', 'Mbemba', 'M', ['Grâce'], 11, 15],
  ['Fanta', 'Camara', 'F', ['Oumou', 'Sékou'], 13, 290],
  ['Gabriel', 'Roussel', 'M', ['Camille', 'Antoine'], 6, 35],
  ['Hana', 'Bouzid', 'F', ['Rachida'], 14, 190],
  ['Issa', 'Keita', 'M', ['Assetou', 'Bakary'], 8, 275],
  ['Julia', 'Kowalski', 'F', ['Ewa', 'Piotr'], 9, 110],
  ['Kylian', 'Baptiste', 'M', ['Murielle'], 12, 245],
  ['Lilou', 'Garnier', 'F', ['Émilie', 'Vincent'], 3, 60],
  ['Malik', 'Zerrouki', 'M', ['Djamila', 'Hakim'], 4, 180],
  ['Nina', 'Popescu', 'F', ['Ioana'], 5, 240],
  ['Oumar', 'Sow', 'M', ['Aïssatou'], 15, 50],
  ['Priya', 'Nair', 'F', ['Lakshmi', 'Arun'], 11, 130],
  ['Robin', 'Marchand', 'M', ['Delphine', 'Olivier'], 7, 300],
  ['Salomé', 'Blanchard', 'F', ['Virginie'], 13, 5],
];

/** Dossiers laissés vides pour essayer la saisie d'une fiche. */
const WITHOUT_RECORD = new Set(['Zoé', 'Dylan', 'Nina']);

const HEALTH: Record<string, Partial<ChildRecord['health']>> = {
  Lina: {
    allergies: 'Arachides et fruits à coque',
    treatment: 'Antihistaminique et stylo auto-injecteur, dans la trousse à son nom.',
    diet: 'Sans arachide ni fruits à coque',
    instructions:
      'Trousse d’urgence toujours avec l’animateur. Au moindre signe, suivre le PAI et appeler le 15.',
    hasCarePlan: true,
  },
  Yanis: {
    treatment: 'Ventoline, 2 bouffées en cas de gêne respiratoire (ordonnance jointe au PAI).',
    instructions: 'Asthme à l’effort. Inhalateur dans la poche avant du sac, échauffement progressif.',
    hasCarePlan: true,
  },
  Fanta: {
    instructions: 'Drépanocytose : bien boire, éviter le froid et l’effort intense. Suivre le PAI.',
    hasCarePlan: true,
  },
  Issa: { allergies: 'Pollens', instructions: 'Lunettes à garder pendant le sport.' },
  Emma: { allergies: 'Crustacés', diet: 'Sans crustacés' },
  Malik: { allergies: 'Protéines de lait de vache', diet: 'Sans lait', hasCarePlan: true },
  Chiara: { allergies: 'Piqûres de guêpe', instructions: 'Gonflement important l’été dernier : surveiller.' },
  Noah: { diet: 'Sans viande' },
  Aya: { diet: 'Sans porc' },
  Priya: { diet: 'Végétarien' },
  Bilal: { diet: 'Sans porc', instructions: 'Appareil dentaire.' },
  Tom: { instructions: 'Doudou dans le sac pour la sieste.' },
  Robin: {
    instructions: 'Porte un appareil auditif à droite : lui parler de face, le retirer à la piscine.',
  },
  Salomé: { instructions: 'Entorse de la cheville le mois dernier : reprise progressive du sport.' },
};

const PICKUP: Record<string, readonly [firstName: string, relationship: string]> = {
  Lina: ['Omar', 'Grand-père'],
  Aya: ['Mamadou', 'Frère'],
  Jade: ['Monique', 'Grand-mère'],
  Inaya: ['Awa', 'Tante'],
  Nour: ['Zohra', 'Grand-mère'],
  Tom: ['Lucie', 'Nourrice'],
  Mia: ['Sofia', 'Voisine'],
  Ismaël: ['Salif', 'Oncle'],
  Hugo: ['Monique', 'Grand-mère'],
  Gabriel: ['Inès', 'Baby-sitter'],
  Lilou: ['Bernard', 'Grand-père'],
  Malik: ['Lydia', 'Tante'],
};

const STREETS = ['rue des Exemples', 'allée Fictive', 'avenue de la Démo', 'place du Modèle'];
const DOCTORS = ['Dr Fictif Aubry', 'Dr Fictive Lemoine', 'Dr Fictif Benhamou'];
const GRADES = 'PS MS GS CP CE1 CE2 CM1 CM2 6e 5e 4e 3e 2de 1re Tle'.split(' ');

const digits = (n: number) =>
  String(n)
    .padStart(4, '0')
    .replace(/(..)(..)/, '$1 $2');
// Tranches que l'Arcep réserve aux œuvres de fiction : aucun de ces numéros n'est attribué.
const mobile = (n: number) => `06 39 98 ${digits(n)}`;
const landline = (n: number) => `01 99 00 ${digits(n)}`;
const mailName = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[^a-zA-Z]/g, '')
    .toLowerCase();

function schooling(birthDate: Date, now: Date): { school: string; schoolClass: string } {
  const yearStart = now.getUTCFullYear() - (now.getUTCMonth() < 7 ? 1 : 0);
  const grade = Math.min(Math.max(yearStart - birthDate.getUTCFullYear() - 3, 0), GRADES.length - 1);
  const school =
    grade < 3
      ? 'Maternelle des Coquelicots (fictive)'
      : grade < 8
        ? 'École des Érables (fictive)'
        : grade < 12
          ? 'Collège du Canal (fictif)'
          : 'Lycée des Horizons (fictif)';
  return { school, schoolClass: GRADES[grade]! };
}

const families: readonly Family[] = [
  ...registered,
  ...newChildren.map(([first, last, sex, parents]): Family => [first, last, sex, parents]),
];
const households = [...new Set(families.map((f) => f[1]))];

export interface DemoFile {
  firstName: string;
  lastName: string;
  record: (birthDate: Date, now: Date) => ChildRecord;
  documents: readonly DocumentKind[];
}

function documentsFor(index: number, hasCarePlan: boolean): DocumentKind[] {
  if (hasCarePlan || index % 3 !== 2) return ['vaccines', 'insurance', 'family_quotient', 'photo'];
  return index % 2 === 0 ? ['vaccines', 'photo'] : ['insurance'];
}

export const files: readonly DemoFile[] = families
  .map(([firstName, lastName, sex, parents], index): DemoFile => {
    const household = households.indexOf(lastName) + 1;
    const guardians = parents.map((parent, i): Guardian => ({
      firstName: parent,
      lastName,
      email: `${mailName(parent)}.${mailName(lastName)}@exemple.test`,
      mobilePhone: mobile(household * 10 + i),
      homePhone: i === 0 && household % 3 === 0 ? landline(household * 10) : '',
      address: `${household} ${STREETS[household % STREETS.length]}`,
      postalCode: '93600',
      city: 'Aulnay-sous-Bois',
    }));
    const pickup = PICKUP[firstName];
    const health = HEALTH[firstName] ?? {};
    return {
      firstName,
      lastName,
      documents: documentsFor(index, health.hasCarePlan ?? false),
      record: (birthDate, now) => {
        const { school, schoolClass } = schooling(birthDate, now);
        const isTeen = GRADES.indexOf(schoolClass) >= 8;
        return {
          ...EMPTY_RECORD,
          sex,
          birthPlace: index % 4 === 0 ? 'Paris' : 'Aulnay-sous-Bois',
          school,
          schoolClass,
          guardians,
          pickupPersons: pickup
            ? [{ firstName: pickup[0], lastName, phone: mobile(household * 10 + 5), relationship: pickup[1] }]
            : [],
          insurance: {
            company: 'Assurance Exemple',
            policyNumber: `DEMO-${String(index + 1).padStart(5, '0')}`,
          },
          health: {
            ...EMPTY_RECORD.health,
            allergies: 'Aucune connue',
            hasCarePlan: false,
            doctorName: DOCTORS[household % DOCTORS.length]!,
            doctorPhone: landline(9000 + (household % DOCTORS.length)),
            ...health,
          },
          permissions: {
            leavesAlone: isTeen && index % 2 === 0,
            photos: index % 5 !== 1,
            emergencyCare: true,
          },
        };
      },
    };
  })
  .filter((file) => !WITHOUT_RECORD.has(file.firstName));
