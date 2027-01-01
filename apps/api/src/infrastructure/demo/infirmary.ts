import type { FollowUpKind } from '../../domain/infirmary/care-record.js';
import type { InfirmaryInfo } from '../../domain/infirmary/infirmary-info.js';
import type { Timeline } from './timeline.js';

export const infirmaryInfo: InfirmaryInfo = {
  structureName: 'Accueil de loisirs Les Coquelicots (fictif)',
  manager: 'Samia Rahmani',
  deputy: 'Julien Astier',
  careTeam: 'Toute l’équipe, référente : Inès',
  kitLocation: 'Bureau d’accueil, étagère blanche à gauche de la porte. Trousse de sortie au même endroit.',
};

export interface DemoCare {
  child: string;
  author: string;
  occurredAt: Date;
  circumstances: string;
  care: string;
  medication?: string;
  alert?: boolean;
  followUps?: readonly { kind: FollowUpKind; text: string; author: string; minutesAfter: number }[];
}

const samu = (author: string, text: string, minutesAfter = 5) =>
  ({ kind: 'samu_called', text, author, minutesAfter }) as const;
const family = (author: string, text: string, minutesAfter = 90) =>
  ({ kind: 'family_informed', text, author, minutesAfter }) as const;
const note = (author: string, text: string, minutesAfter = 60) =>
  ({ kind: 'note', text, author, minutesAfter }) as const;

const SCRATCH = 'Lavage à l’eau et au savon, pansement.';
const COLD = 'Poche de froid dans un linge, 10 minutes.';

export const careRecords = (t: Timeline): DemoCare[] => [
  {
    child: 'Kenza',
    author: 'Karim',
    occurredAt: t.hoursAgo(2.5),
    circumstances: 'Choc tête contre tête pendant le futsal. Consciente, dit avoir mal au front.',
    care: 'Jeu arrêté, jeune non déplacée, un adulte reste à côté. Poche de froid dans un linge.',
    alert: true,
    followUps: [samu('Karim', 'Avis du 15 : pas de transport, surveillance et rappel au moindre signe.', 4)],
  },
  {
    child: 'Hugo',
    author: 'Léa',
    occurredAt: t.hoursAgo(4),
    circumstances: 'Genou écorché en courant dans la cour.',
    care: SCRATCH,
  },
  {
    child: 'Yanis',
    author: 'Mehdi',
    occurredAt: t.hoursAgo(5.5),
    circumstances: 'Essoufflé et toux après le rugby à toucher.',
    care: 'Mis au repos assis, inhalateur pris selon le PAI. Respiration normale après 10 minutes.',
    medication: 'Ventoline, 2 bouffées',
    followUps: [
      family('Mehdi', 'Mère prévenue par téléphone.', 20),
      note('Mehdi', 'Reste sur un jeu calme.'),
    ],
  },
  {
    child: 'Lilou',
    author: 'Awa',
    occurredAt: t.hoursAgo(7),
    circumstances: 'Doigt pincé dans la porte de la maisonnette.',
    care: 'Doigt passé sous l’eau froide. Pas de plaie, bouge normalement.',
    followUps: [family('Awa', 'À dire au départ : fait.', 180)],
  },
  {
    child: 'Emma',
    author: 'Inès',
    occurredAt: t.hoursAgo(8),
    circumstances: 'Petite brûlure au doigt en touchant la plaque du four.',
    care: 'Doigt sous l’eau tempérée 15 minutes, pansement non adhésif. Rougeur sans cloque.',
    followUps: [family('Inès', 'Père prévenu par téléphone, d’accord pour surveiller.', 25)],
  },
  {
    child: 'Bilal',
    author: 'Karim',
    occurredAt: t.workdayAgo(2, '11:10'),
    circumstances: 'Cheville tordue en retombant au basket.',
    care: 'Arrêt du jeu, cheville surélevée, poche de froid dans un linge.',
    followUps: [
      family('Samia', 'Mère prévenue, vient le chercher à 12 h 30.', 15),
      note('Samia', 'La mère confirme une entorse légère, pas de sport pendant 10 jours.', 1300),
    ],
  },
  {
    child: 'Gabriel',
    author: 'Léa',
    occurredAt: t.workdayAgo(2, '15:20'),
    circumstances: 'Saignement de nez pendant l’atelier théâtre.',
    care: 'Assis, tête penchée en avant, narine pincée 10 minutes. Saignement arrêté.',
    followUps: [family('Léa', 'Dit au père au départ.', 120)],
  },
  {
    child: 'Malik',
    author: 'Awa',
    occurredAt: t.workdayAgo(3, '16:25'),
    circumstances:
      'A croqué dans le biscuit d’un autre enfant, contenant du lait. Plaques rouges autour de la bouche.',
    care: 'PAI suivi, traitement donné, enfant gardé assis sous surveillance. Plaques parties en 30 minutes.',
    medication: 'Antihistaminique, dose prévue au PAI',
    alert: true,
    followUps: [
      samu('Samia', 'Avis du 15 : rester sur le PAI, rappeler si gêne pour respirer.', 3),
      family('Samia', 'Mère prévenue tout de suite, arrivée à 16 h 50.', 6),
      note('Samia', 'Goûters à étiqueter par enfant à partir de demain.', 120),
    ],
  },
  {
    child: 'Aya',
    author: 'Chloé',
    occurredAt: t.workdayAgo(4, '10:40'),
    circumstances: 'Mal au ventre depuis le matin, sans fièvre.',
    care: 'Repos allongée, verre d’eau, température prise : 36,9 °C.',
    followUps: [family('Chloé', 'Mère prévenue, Aya va mieux après le repas.', 110)],
  },
  {
    child: 'Rayan',
    author: 'Mehdi',
    occurredAt: t.workdayAgo(5, '14:50'),
    circumstances: 'Chute en trottinette, casque porté. Paume éraflée.',
    care: 'Graviers retirés à l’eau, savon, compresse et bande.',
    followUps: [family('Mehdi', 'Dit au père au départ.', 150)],
  },
  {
    child: 'Ismaël',
    author: 'Awa',
    occurredAt: t.workdayAgo(6, '10:15'),
    circumstances: 'Mordu à l’avant-bras par un autre enfant.',
    care: 'Lavage à l’eau et au savon, poche de froid. Marque sans plaie.',
    followUps: [
      family('Awa', 'Les deux familles ont été prévenues.', 30),
      note('Samia', 'Point fait avec l’équipe des petits.', 400),
    ],
  },
  {
    child: 'Chiara',
    author: 'Léa',
    occurredAt: t.workdayAgo(7, '15:05'),
    circumstances: 'Écharde dans la paume après la construction de cabanes.',
    care: 'Zone lavée, écharde retirée à la pince désinfectée, pansement.',
  },
  {
    child: 'Sacha',
    author: 'Karim',
    occurredAt: t.workdayAgo(8, '11:25'),
    circumstances: 'Chute de sa hauteur au gymnase, arrière de la tête au sol. Perte de connaissance brève.',
    care: 'Jeune laissé au sol sans être déplacé, couvert, surveillé en continu jusqu’à l’arrivée des secours.',
    alert: true,
    followUps: [
      samu('Karim', 'Le 15 envoie les pompiers.', 1),
      {
        kind: 'firefighters_came',
        text: 'Transport à l’hôpital, Karim accompagne.',
        author: 'Samia',
        minutesAfter: 14,
      },
      family('Samia', 'Mère prévenue, rejoint l’hôpital.', 5),
      note('Samia', 'Sorti le soir même, repos conseillé. Déclaration d’accident faite.', 480),
    ],
  },
  {
    child: 'Robin',
    author: 'Inès',
    occurredAt: t.workdayAgo(9, '16:30'),
    circumstances: 'Coupure légère à l’index avec un couteau à bout rond.',
    care: 'Lavage, compression 5 minutes, pansement. Coupure superficielle.',
    followUps: [family('Inès', 'Dit à la mère au départ.', 60)],
  },
  {
    child: 'Fanta',
    author: 'Chloé',
    occurredAt: t.workdayAgo(10, '14:15'),
    circumstances: 'Douleurs aux jambes en rentrant du froid.',
    care: 'Mise au chaud, boisson, PAI suivi. Aucun traitement donné sur place.',
    alert: true,
    followUps: [
      samu('Samia', 'Avis du 15 : repos au chaud, consultation dans la journée.', 4),
      family('Samia', 'Père prévenu, vient la chercher à 15 h.', 7),
    ],
  },
  {
    child: 'Julia',
    author: 'Mehdi',
    occurredAt: t.workdayAgo(11, '10:50'),
    circumstances: 'Ballon reçu sur le nez, pas de saignement.',
    care: COLD,
    followUps: [family('Mehdi', 'Dit à la mère au départ.', 380)],
  },
  {
    child: 'Louise',
    author: 'Léa',
    occurredAt: t.workdayAgo(13, '15:35'),
    circumstances: 'Coude éraflé pendant la balle aux prisonniers.',
    care: SCRATCH,
  },
  {
    child: 'Kylian',
    author: 'Karim',
    occurredAt: t.workdayAgo(14, '14:40'),
    circumstances: 'Doigt retourné en réceptionnant le ballon de handball.',
    care: COLD,
    followUps: [family('Karim', 'Mère prévenue, radio faite le lendemain : rien de cassé.', 1500)],
  },
  {
    child: 'Mia',
    author: 'Awa',
    occurredAt: t.workdayAgo(16, '12:45'),
    circumstances: 'Vomissement après le repas, 38,4 °C.',
    care: 'Isolée au calme avec un adulte, eau par petites gorgées. Aucun médicament donné.',
    followUps: [family('Samia', 'Père venu la chercher à 13 h 30.', 10)],
  },
  {
    child: 'Anaïs',
    author: 'Inès',
    occurredAt: t.workdayAgo(18, '11:05'),
    circumstances: 'Colle dans l’œil droit pendant l’atelier.',
    care: 'Œil rincé à l’eau tiède 10 minutes. Plus de gêne ensuite.',
    followUps: [family('Inès', 'Mère prévenue par téléphone.', 20)],
  },
];
