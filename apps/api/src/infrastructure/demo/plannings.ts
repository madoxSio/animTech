import type { AgeGroup, PlanItem } from '../../domain/planning/activity-plan.js';
import { addDays } from '../../domain/planning/week.js';
import type { Timeline } from './timeline.js';

type Workshop = readonly [title: string, location: string, ageGroup: AgeGroup, notes?: string];

interface Programme {
  workshops: readonly Workshop[];
  /** Fins d'après-midi, du lundi au vendredi. */
  evenings: readonly (Workshop | null)[];
}

const PROGRAMMES: Record<string, Programme> = {
  Léa: {
    workshops: [
      ['Fresque collective', 'Salle arc-en-ciel', '6-11', 'Peinture, rouleaux, bâche'],
      ['Initiation théâtre', 'Salle arc-en-ciel', '6-11', 'Textes photocopiés en 15 exemplaires'],
      ['Grand jeu « Chasse au trésor »', 'Cour', 'all', 'Énigmes à cacher avant 13 h 30'],
      ['Masques et carnaval', 'Salle arc-en-ciel', '6-11', 'Carton, élastiques, gommettes'],
      ['Course d’orientation', 'Cour', '6-11', 'Plans, balises, sifflet'],
      ['Atelier bracelets', 'Salle arc-en-ciel', '6-11', 'Fils de coton, ciseaux'],
      ['Balle aux prisonniers', 'Cour', '6-11', 'Repli en salle arc-en-ciel s’il pleut'],
      ['Origami géant', 'Salle arc-en-ciel', '6-11', 'Papier kraft'],
      ['Rallye photo', 'Cour', '6-11', '4 appareils, vérifier les autorisations photo'],
      ['Jeu de l’oie grandeur nature', 'Cour', 'all', 'Dé en mousse, cases plastifiées'],
      ['Décor du spectacle', 'Salle arc-en-ciel', '6-11', 'Cartons récupérés, peinture'],
      ['Improvisation', 'Salle arc-en-ciel', '6-11'],
    ],
    evenings: [
      ['Jeux de société', 'Salle arc-en-ciel', 'all'],
      null,
      ['Bilan de la journée avec les enfants', 'Salle arc-en-ciel', '6-11'],
      ['Chant', 'Salle arc-en-ciel', 'all'],
      null,
    ],
  },
  Karim: {
    workshops: [
      ['Tournoi de futsal', 'Gymnase', '12-17', 'Chasubles et 2 ballons'],
      ['Basket 3 contre 3', 'Gymnase', '12-17', 'Chronomètre, feuille de scores'],
      ['Atelier fusées à eau', 'Parvis', '6-11', 'Bouteilles, bouchons, pompe'],
      ['Badminton en double', 'Gymnase', '12-17', '8 raquettes, filets à monter'],
      ['Renforcement musculaire', 'Gymnase', '12-17', 'Tapis, sans charge'],
      ['Ultimate', 'Parvis', '12-17', 'Frisbees, plots'],
      ['Parcours de motricité', 'Gymnase', '6-11', 'Tapis, cerceaux, bancs'],
      ['Initiation à la boxe éducative', 'Gymnase', '12-17', 'Gants, touche légère uniquement'],
      ['Défis sportifs par équipe', 'Gymnase', 'all', '6 ateliers, rotation toutes les 10 min'],
      ['Handball', 'Gymnase', '12-17'],
      ['Jeux d’opposition', 'Gymnase', '6-11', 'Tapis, pieds nus'],
      ['Tennis de table', 'Parvis', '12-17', '3 tables, repli au gymnase'],
    ],
    evenings: [
      null,
      ['Foot libre', 'Parvis', '12-17'],
      ['Étirements et retour au calme', 'Gymnase', 'all'],
      null,
      ['Conseil des ados', 'Gymnase', '12-17', 'Choix de la sortie du mois'],
    ],
  },
  Inès: {
    workshops: [
      ['Atelier pâte à sel', 'Atelier', '3-5', 'Farine, sel, rouleaux'],
      ['Gâteau au yaourt', 'Cuisine', '6-11', 'Relire les allergies avant les courses'],
      ['Bouturage et plantations', 'Atelier', '6-11', 'Terreau, pots, arrosoir'],
      ['Pizzas maison', 'Cuisine', '12-17', '2 fours, prévoir une pâte sans lait'],
      ['Peinture au doigt', 'Atelier', '3-5', 'Blouses'],
      ['Petits chimistes', 'Atelier', '6-11', 'Bicarbonate, vinaigre, lunettes'],
      ['Brochettes de fruits', 'Cuisine', '3-5', 'Découpe faite par l’adulte'],
      ['Couture : trousse zippée', 'Atelier', '12-17', '2 machines, 1 adulte à côté'],
      ['Pain et petits pains', 'Cuisine', '6-11', 'Levée de 45 min à prévoir'],
      ['Mangeoires à oiseaux', 'Atelier', '6-11', 'Bouteilles, ficelle, graines'],
      ['Cookies du vendredi', 'Cuisine', '6-11', 'Sans fruits à coque'],
      ['Argile', 'Atelier', 'all', 'Nappes, eau, outils'],
    ],
    evenings: [
      ['Préparation du goûter', 'Cuisine', '6-11'],
      ['Atelier recyclage', 'Atelier', '6-11'],
      null,
      ['Préparation du goûter', 'Cuisine', '12-17'],
      ['Rangement du matériel avec les enfants', 'Atelier', 'all'],
    ],
  },
  Mehdi: {
    workshops: [
      ['Cirque : jonglage et équilibre', 'Salle polyvalente', '6-11', 'Balles, assiettes, tapis'],
      ['Skate et trottinette', 'City-stade', '12-17', 'Casques et protections obligatoires'],
      ['Danse hip-hop', 'Salle polyvalente', '12-17', 'Enceinte, playlist relue'],
      ['Rugby à toucher', 'City-stade', '6-11', 'Chasubles, ballons taille 3'],
      ['Magie : trois tours à apprendre', 'Salle polyvalente', '6-11', 'Cartes, pièces, foulards'],
      ['Athlétisme', 'City-stade', '12-17', 'Plots, décamètre'],
      ['Percussions corporelles', 'Salle polyvalente', 'all'],
      ['Double dutch', 'City-stade', '12-17', 'Cordes longues'],
      ['Ombres chinoises', 'Salle polyvalente', '6-11', 'Drap blanc, projecteur'],
      ['Thèque', 'City-stade', '6-11', 'Battes en mousse'],
      ['Répétition du spectacle', 'Salle polyvalente', '6-11', 'Groupe des 12 inscrits'],
      ['Kin-ball', 'Salle polyvalente', '12-17', 'Ballon à gonfler avant'],
    ],
    evenings: [
      ['Jeux de cour', 'City-stade', 'all'],
      ['Battle de danse', 'Salle polyvalente', '12-17'],
      null,
      ['Jeux de cour', 'City-stade', 'all'],
      ['Boum du vendredi', 'Salle polyvalente', 'all', 'Volume limité, fin à 17 h 15'],
    ],
  },
  Chloé: {
    workshops: [
      ['Stop motion', 'Salle informatique', '12-17', '4 tablettes chargées, pâte à modeler'],
      ['Club lecture', 'Bibliothèque', '6-11', 'Mallette BD'],
      ['Premiers pas en programmation', 'Salle informatique', '6-11', '8 postes, travail en binôme'],
      ['Écriture de slam', 'Bibliothèque', '12-17'],
      ['Journal du centre', 'Salle informatique', '12-17', 'Appareil photo, maquette'],
      ['Philo des enfants', 'Bibliothèque', '6-11', 'Thème : c’est quoi un ami ?'],
      ['Radio : enregistrer une émission', 'Salle informatique', '12-17', 'Micros, casques'],
      ['Jeux d’échecs', 'Bibliothèque', 'all', '6 échiquiers'],
      ['Affiche numérique', 'Salle informatique', '12-17'],
      ['Bande dessinée en 6 cases', 'Bibliothèque', '6-11', 'Feutres fins, gabarits'],
      ['Vérifier une info en ligne', 'Salle informatique', '12-17', 'Exemples préparés'],
      ['Kamishibaï', 'Bibliothèque', '6-11'],
    ],
    evenings: [
      ['Aide aux devoirs', 'Bibliothèque', '6-11'],
      ['Aide aux devoirs', 'Bibliothèque', '12-17'],
      null,
      ['Aide aux devoirs', 'Bibliothèque', '6-11'],
      null,
    ],
  },
  Awa: {
    workshops: [
      ['Contes et marionnettes', 'Salle des petits', '3-5', 'Castelet, 6 marionnettes'],
      ['Parcours des petits lapins', 'Dojo', '3-5', 'Tunnel, tapis, cerceaux'],
      ['Gommettes et collages', 'Salle des petits', '3-5'],
      ['Éveil corporel', 'Dojo', '3-5', 'Foulards, musique douce'],
      ['Comptines signées', 'Salle des petits', '3-5'],
      ['Jeux d’eau', 'Salle des petits', '3-5', 'Bacs, serviettes, change de rechange'],
      ['Yoga des animaux', 'Dojo', '3-5', 'Un tapis par enfant'],
      ['Loto des odeurs', 'Salle des petits', '3-5', 'Sans fruits à coque'],
      ['Construction en cartons', 'Salle des petits', '3-5', 'Cartons, gros scotch'],
      ['Ballons et parachute', 'Dojo', '3-5', 'Toile de parachute'],
      ['Pâte à modeler maison', 'Salle des petits', '3-5', 'Farine, sel, colorant'],
      ['Ronde et jeux chantés', 'Dojo', '3-5'],
    ],
    evenings: [
      ['Temps calme et histoires', 'Salle des petits', '3-5'],
      ['Jeux libres surveillés', 'Salle des petits', '3-5'],
      ['Temps calme et histoires', 'Salle des petits', '3-5'],
      null,
      ['Accueil des familles', 'Salle des petits', '3-5', 'Montrer les réalisations de la semaine'],
    ],
  },
};

const DAY_SLOTS = [
  ['10:00', '11:30'],
  ['14:00', '15:45'],
] as const;

function weekItems(author: string, weekOffset: number, weekStart: string): Omit<PlanItem, 'id'>[] {
  const { workshops, evenings } = PROGRAMMES[author]!;
  const item = (weekday: number, [startTime, endTime]: readonly [string, string], workshop: Workshop) => {
    const [title, location, ageGroup, notes = ''] = workshop;
    return { day: addDays(weekStart, weekday), startTime, endTime, title, location, ageGroup, notes };
  };
  return evenings.flatMap((evening, weekday) => [
    ...DAY_SLOTS.map((slot, i) => {
      const index = (weekOffset + 1) * 7 + weekday * DAY_SLOTS.length + i;
      return item(weekday, slot, workshops[index % workshops.length]!);
    }),
    ...(evening ? [item(weekday, ['16:15', '17:15'], evening)] : []),
  ]);
}

export interface DemoPlan {
  author: string;
  weekStart: string;
  items: Omit<PlanItem, 'id'>[];
  sentAt: Date | null;
  review: { at: Date; comment: string | null } | null;
}

export function plannings(t: Timeline): DemoPlan[] {
  const plan = (
    week: number,
    author: string,
    sentAt: Date | null = null,
    reviewedAt: Date | null = null,
    comment: string | null = null,
  ): DemoPlan => {
    const weekStart = t.week(week);
    return {
      author,
      weekStart,
      items: weekItems(author, week, weekStart),
      sentAt,
      review: reviewedAt && { at: reviewedAt, comment },
    };
  };
  const team = Object.keys(PROGRAMMES);

  return [
    ...team.map((author, i) => plan(-1, author, t.daysAgo(15, `1${i}:20`), t.daysAgo(14, `1${i}:05`))),
    ...team.map((author, i) => plan(0, author, t.daysAgo(8, `1${i}:40`), t.daysAgo(7, `1${i}:15`))),

    plan(1, 'Léa', t.daysAgo(4, '11:10'), t.daysAgo(3, '09:30')),
    plan(1, 'Inès', t.daysAgo(4, '14:25'), t.daysAgo(3, '09:42')),
    plan(1, 'Awa', t.daysAgo(3, '10:05'), t.daysAgo(2, '17:20')),
    plan(1, 'Mehdi', t.daysAgo(3, '16:45'), t.daysAgo(2, '17:31')),
    plan(1, 'Karim', t.hoursAgo(5)),
    plan(
      1,
      'Chloé',
      t.daysAgo(2, '15:10'),
      t.daysAgo(1, '09:15'),
      'La salle informatique est prise mardi matin par la mairie. Propose autre chose sur ce créneau.',
    ),

    plan(2, 'Inès', t.hoursAgo(7)),
    plan(2, 'Mehdi', t.hoursAgo(6)),
    plan(2, 'Awa', t.hoursAgo(3)),
    plan(
      2,
      'Léa',
      t.daysAgo(2, '18:05'),
      t.daysAgo(1, '10:40'),
      'Très bien, mais il manque un repli en cas de pluie pour les jeux dans la cour.',
    ),
    plan(
      2,
      'Karim',
      t.daysAgo(1, '12:15'),
      t.hoursAgo(8),
      'Trop de sport d’affilée jeudi : prévois un temps calme et précise qui encadre le renforcement musculaire.',
    ),
    plan(2, 'Chloé', t.daysAgo(3, '11:50'), t.daysAgo(1, '11:00')),

    plan(3, 'Mehdi', t.hoursAgo(4)),
    plan(3, 'Léa'),
    plan(3, 'Karim'),
    plan(3, 'Inès'),
  ];
}
