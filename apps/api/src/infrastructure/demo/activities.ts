import type { Timeline } from './timeline.js';

export interface DemoActivity {
  title: string;
  startsAt: Date;
  endsAt: Date;
  capacity: number;
  staffCount: number;
  closed: boolean;
  ages: readonly [min: number, max: number];
  target: number;
  author: string;
  messages: readonly (readonly [author: string, text: string])[];
}

type Options = { closed?: boolean; messages?: DemoActivity['messages'] };

export function demoActivities(t: Timeline): DemoActivity[] {
  const activity = (
    title: string,
    author: string,
    [week, weekday, start, end]: readonly [number, number, string, string],
    [capacity, staffCount, target]: readonly [number, number, number],
    ages: DemoActivity['ages'],
    { closed = false, messages = [] }: Options = {},
  ): DemoActivity => ({
    title,
    author,
    startsAt: t.inWeek(week, weekday, start),
    endsAt: t.inWeek(week, weekday, end),
    capacity,
    staffCount,
    closed,
    ages,
    target,
    messages,
  });

  return [
    activity('Patinoire', 'Karim', [1, 0, '14:00', '17:00'], [24, 2, 17], [8, 17], {
      messages: [
        ['Karim', 'Départ à 13 h 45 devant le portail. Gants obligatoires, j’ai 6 paires en plus.'],
        ['Inès', 'Je viens avec toi. Je prends la trousse de sortie et les fiches.'],
        ['Karim', 'Merci. Fanta évite le froid : on lui propose un autre groupe ?'],
        ['Samia', 'Oui, vois avec sa famille et avec Chloé pour lundi.'],
        ['Chloé', 'Pas de souci, je la prends au club lecture.'],
      ],
    }),
    activity('Ludothèque', 'Léa', [1, 0, '10:00', '11:30'], [12, 1, 12], [6, 11], {
      messages: [
        ['Léa', 'Complet ! Je note ceux qui voulaient venir pour la prochaine fois.'],
        ['Chloé', 'Kenza et Julia sont déçues, tu peux commencer par elles ?'],
        ['Léa', 'Oui, c’est noté.'],
      ],
    }),
    activity('Musée des sciences', 'Chloé', [1, 2, '09:30', '16:30'], [30, 3, 22], [8, 17], {
      messages: [
        ['Chloé', 'Réservation confirmée pour 30 jeunes, visite guidée à 10 h 30.'],
        ['Mehdi', 'On prend le RER ou le car ?'],
        ['Chloé', 'Le car, départ 9 h 30 précises. Pique-nique fourni par les familles.'],
        ['Samia', 'Pense à la liste des régimes et aux deux PAI du groupe.'],
        ['Chloé', 'Imprimée, avec les téléphones des familles.'],
      ],
    }),
    activity('Ferme pédagogique', 'Awa', [1, 2, '09:00', '12:00'], [16, 2, 13], [3, 5], {
      messages: [
        ['Awa', 'Bottes et change complet pour chaque enfant.'],
        ['Léa', 'Je peux t’aider pour l’habillage à 8 h 45.'],
        ['Awa', 'Super. Malik a son PAI, je garde sa trousse sur moi.'],
      ],
    }),
    activity('Escalade', 'Mehdi', [1, 3, '14:00', '16:00'], [10, 1, 10], [10, 17], {
      messages: [
        ['Mehdi', 'Complet à 10. Le moniteur de la salle nous attend à 13 h 50.'],
        ['Karim', 'Salomé reprend doucement après son entorse, à voir avec le moniteur.'],
      ],
    }),
    activity('Atelier boulangerie', 'Inès', [1, 4, '10:00', '11:30'], [10, 1, 7], [6, 11], {
      messages: [
        ['Inès', 'J’ai relu les allergies du groupe, recette sans fruits à coque.'],
        ['Samia', 'Parfait, merci Inès.'],
      ],
    }),
    activity('Soirée jeux ados', 'Karim', [1, 4, '18:30', '21:30'], [20, 2, 12], [12, 17], {
      messages: [
        ['Karim', 'Qui s’occupe des pizzas ?'],
        ['Inès', 'Moi, j’en fais deux sans porc et une végétarienne.'],
        ['Samia', 'Ceux qui rentrent seuls : vérifier l’autorisation sur la fiche.'],
      ],
    }),
    activity('Piscine, groupe des 6-11 ans', 'Mehdi', [2, 0, '14:00', '16:00'], [16, 2, 13], [6, 11], {
      messages: [
        ['Mehdi', 'Il me manque 3 maillots, je préviens les familles ce soir.'],
        ['Inès', 'Robin retire son appareil auditif : il faut lui parler de face.'],
      ],
    }),
    activity('Éveil musical avec intervenant', 'Awa', [2, 1, '10:00', '11:00'], [12, 1, 8], [3, 5], {
      messages: [['Awa', '8 enfants, c’est le maximum avec un seul adulte pour les moins de 6 ans.']],
    }),
    activity('Tournoi inter-centres de futsal', 'Karim', [2, 2, '13:30', '17:30'], [14, 2, 14], [11, 17], {
      closed: true,
      messages: [
        ['Karim', 'Liste envoyée aux organisateurs, inscriptions closes.'],
        ['Samia', 'Bonne chance à l’équipe !'],
      ],
    }),
    activity('Forêt : cabanes et traces d’animaux', 'Léa', [2, 2, '09:30', '16:30'], [24, 2, 15], [6, 11], {
      messages: [
        ['Léa', 'Repli prévu à la salle arc-en-ciel s’il pleut. Décision la veille à 17 h.'],
        ['Chloé', 'Je t’accompagne avec le deuxième groupe.'],
      ],
    }),
    activity('Studio radio', 'Chloé', [2, 3, '14:00', '16:00'], [8, 1, 6], [11, 17]),
    activity('Motricité au gymnase', 'Awa', [2, 4, '09:30', '11:00'], [16, 2, 11], [3, 5]),
    activity('Spectacle : répétition générale', 'Léa', [2, 4, '14:00', '16:00'], [20, 2, 12], [6, 14], {
      messages: [
        ['Léa', 'Costumes prêts, il reste le décor de la scène 2.'],
        ['Mehdi', 'Je gère le son et la lumière.'],
      ],
    }),
    activity('Visite d’une caserne', 'Mehdi', [3, 1, '10:00', '12:00'], [20, 2, 9], [6, 14]),
    activity('Laser game', 'Karim', [3, 2, '14:00', '17:00'], [18, 2, 11], [12, 17]),
    activity('Journée au parc animalier', 'Inès', [3, 3, '08:30', '17:30'], [24, 2, 6], [8, 14]),
  ];
}
