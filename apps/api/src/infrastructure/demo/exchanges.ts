import type { Timeline } from './timeline.js';

export const demoNews = (t: Timeline) => [
  {
    title: 'Plannings : à envoyer avant mercredi 18 h',
    body: 'Merci d’envoyer vos plannings deux semaines à l’avance. Pensez au lieu, au matériel et à un repli en cas de pluie : ça évite les allers-retours.',
    publishedAt: t.daysAgo(9, '09:10'),
  },
  {
    title: 'Trousse de secours complétée',
    body: 'La trousse du bureau d’accueil et celle des sorties sont complètes. Si vous prenez quelque chose, dites-le à Inès. Tout soin, même bénin, se note dans l’infirmerie.',
    publishedAt: t.daysAgo(6, '12:30'),
  },
  {
    title: 'Fiches des jeunes : pièces manquantes',
    body: 'Plusieurs dossiers sont incomplets (vaccins, assurance, photo). La liste est dans « Jeunes ». Parlez-en aux familles au moment du départ.',
    publishedAt: t.daysAgo(3, '17:45'),
  },
  {
    title: 'Musée des sciences : deux accompagnateurs en plus',
    body: 'Le groupe est presque complet. Chloé cherche un renfort pour la journée, dites-le-lui dans le salon de l’activité.',
    publishedAt: t.daysAgo(1, '11:20'),
  },
  {
    title: 'Goûters : nouvelle règle',
    body: 'À partir de lundi, chaque goûter apporté de la maison est étiqueté au nom de l’enfant. Pas d’échange entre enfants, à cause des allergies.',
    publishedAt: t.hoursAgo(5.2),
  },
];

interface DemoMessage {
  from: string;
  to: string;
  text: string;
  sentAt: Date;
  unread?: boolean;
}

export function directMessages(t: Timeline): DemoMessage[] {
  const talk = (
    people: readonly [string, string],
    lines: readonly (readonly [speaker: 0 | 1, text: string, sentAt: Date, unread?: 'unread'])[],
  ): DemoMessage[] =>
    lines.map(([speaker, text, sentAt, unread]) => ({
      from: people[speaker],
      to: people[speaker === 0 ? 1 : 0],
      text,
      sentAt,
      unread: unread === 'unread',
    }));

  return [
    ...talk(
      ['Léa', 'Samia'],
      [
        [0, 'Bonjour Samia, je viens d’envoyer mon planning dans deux semaines.', t.daysAgo(2, '18:06')],
        [1, 'Merci Léa, je regarde demain matin.', t.daysAgo(2, '18:20')],
        [
          1,
          'C’est bien équilibré. Il manque juste un repli pour la cour, je te le renvoie.',
          t.daysAgo(1, '10:41'),
        ],
        [0, 'Ok, je mets la salle arc-en-ciel en repli et je te le renvoie.', t.daysAgo(1, '12:10')],
        [1, 'Parfait. Tu as besoin d’un deuxième adulte pour la forêt ?', t.hoursAgo(4.5), 'unread'],
      ],
    ),
    ...talk(
      ['Karim', 'Samia'],
      [
        [
          0,
          'Samia, pour le renforcement musculaire de jeudi, c’est moi qui encadre avec Mehdi.',
          t.daysAgo(1, '12:20'),
        ],
        [1, 'D’accord, écris-le dans les notes du créneau. Jeudi est trop chargé en sport.', t.hoursAgo(7.9)],
        [0, 'Compris, je remplace un créneau par un atelier calme.', t.hoursAgo(6.5)],
        [
          0,
          'Et mon planning de la semaine prochaine est envoyé, tu peux le valider ?',
          t.hoursAgo(4.9),
          'unread',
        ],
      ],
    ),
    ...talk(
      ['Inès', 'Samia'],
      [
        [0, 'Il reste peu de compresses dans la trousse de sortie.', t.daysAgo(5, '16:10')],
        [1, 'Commande passée, tu l’auras après-demain.', t.daysAgo(5, '17:02')],
        [0, 'Bien reçu, trousse complète. Merci !', t.daysAgo(3, '09:25')],
        [0, 'Je peux avoir un budget de 30 € pour l’atelier boulangerie ?', t.hoursAgo(3.5), 'unread'],
      ],
    ),
    ...talk(
      ['Chloé', 'Samia'],
      [
        [1, 'La salle informatique est prise mardi matin, tu peux décaler ?', t.daysAgo(1, '09:16')],
        [0, 'Oui, je passe le club lecture mardi et la programmation jeudi.', t.daysAgo(1, '09:50')],
        [1, 'Nickel, renvoie-le quand c’est prêt.', t.daysAgo(1, '09:55')],
      ],
    ),
    ...talk(
      ['Awa', 'Samia'],
      [
        [
          0,
          'La maman de Malik a apporté une nouvelle trousse, je l’ai rangée avec le PAI.',
          t.daysAgo(1, '17:30'),
        ],
        [1, 'Merci Awa. Vérifie la date de péremption avec elle.', t.daysAgo(1, '17:48')],
        [0, 'C’est fait, valable jusqu’en juin.', t.hoursAgo(5)],
      ],
    ),
    ...talk(
      ['Karim', 'Léa'],
      [
        [0, 'Tu me prêtes la cour mercredi après-midi ?', t.daysAgo(3, '14:12')],
        [1, 'Oui si tu me laisses le gymnase jeudi matin.', t.daysAgo(3, '14:30')],
        [0, 'Marché conclu.', t.daysAgo(3, '14:31')],
        [0, 'Tu as vu, Hugo s’est refait mal au genou ?', t.hoursAgo(3.8), 'unread'],
      ],
    ),
    ...talk(
      ['Mehdi', 'Karim'],
      [
        [0, 'Je prends les chasubles pour le rugby, je te les rends à 16 h.', t.daysAgo(2, '13:05')],
        [1, 'Ok, laisse-les au gymnase.', t.daysAgo(2, '13:20')],
        [0, 'On s’entraîne avec l’équipe du tournoi vendredi ?', t.hoursAgo(4.2), 'unread'],
      ],
    ),
    ...talk(
      ['Chloé', 'Inès'],
      [
        [0, 'Tu viens au musée mercredi ? Il me manque un adulte.', t.daysAgo(1, '11:30')],
        [1, 'Je demande à Samia et je te dis.', t.daysAgo(1, '11:45')],
        [0, 'Alors, c’est bon pour mercredi ?', t.hoursAgo(3.1), 'unread'],
      ],
    ),
  ];
}
