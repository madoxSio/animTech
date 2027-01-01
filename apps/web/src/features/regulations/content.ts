export interface Source {
  label: string;
  url: string;
}

export interface Topic {
  id: string;
  title: string;
  rules: string[];
  table?: { head: string[]; rows: string[][] };
  inApp?: string;
  sources: Source[];
}

export const CHECKED_ON = '2027-01-01';

const CASF_STAFF: Source = {
  label: "Code de l'action sociale et des familles, articles R227-12 à R227-22",
  url: 'https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000006074069/LEGISCTA000006196005/',
};
const CASF_GENERAL: Source = {
  label: "Code de l'action sociale et des familles, articles R227-1 à R227-22",
  url: 'https://www.legifrance.gouv.fr/codes/id/LEGISCTA000006190050',
};

export const TOPICS: Topic[] = [
  {
    id: 'encadrement',
    title: "Taux d'encadrement",
    rules: [
      'Nombre de mineurs, au maximum, pour un animateur en accueil de loisirs.',
      'Vacances scolaires, dimanches et samedis sans école : accueil extrascolaire. Les autres jours, mercredi compris : accueil périscolaire.',
      "Les taux « avec PEdT » s'appliquent quand l'accueil fait partie d'un projet éducatif territorial.",
    ],
    table: {
      head: ['Accueil', 'Moins de 6 ans', '6 ans et plus'],
      rows: [
        ['Extrascolaire', '8', '12'],
        ['Périscolaire, plus de 5 h de suite', '8', '12'],
        ['Périscolaire, 5 h ou moins', '10', '14'],
        ['Périscolaire avec PEdT, plus de 5 h', '10', '14'],
        ['Périscolaire avec PEdT, 5 h ou moins', '14', '18'],
      ],
    },
    inApp:
      'animTech applique toujours les taux les plus stricts (8 et 12) et refuse une inscription qui les dépasse.',
    sources: [CASF_STAFF, CASF_GENERAL],
  },
  {
    id: 'qualifications',
    title: "Qualification de l'équipe",
    rules: [
      "Au moins la moitié de l'effectif d'animation requis est titulaire du BAFA, d'un diplôme équivalent, ou agent de la fonction publique dans les conditions prévues par le texte.",
      "Les personnes sans qualification ne dépassent pas 20 % de l'effectif requis. Si l'effectif requis est de trois ou quatre, une seule personne peut être dans ce cas.",
      'Le reste peut être en cours de formation (stagiaires BAFA, par exemple).',
    ],
    sources: [CASF_STAFF],
  },
  {
    id: 'baignade',
    title: 'Baignade',
    rules: [
      "En plus de l'encadrant qualifié : un animateur dans l'eau pour 5 mineurs de moins de 6 ans, ou pour 8 mineurs de 6 ans et plus.",
      'Hors piscine ou baignade aménagée et surveillée : 20 mineurs au plus dans l’eau s’ils ont moins de 6 ans, 40 s’ils ont 6 ans et plus.',
      'Hors piscine, la zone est délimitée : bouées reliées par un filin pour les moins de 12 ans, balises pour les 12 ans et plus.',
      'En piscine surveillée, un groupe de 8 mineurs au plus, tous âgés de 12 ans et plus, peut se baigner sans animateur sur place si le directeur et l’encadrant se sont mis d’accord avant.',
    ],
    inApp:
      "animTech ne vérifie pas encore ce taux : pour une sortie piscine, c'est à l'équipe de le contrôler.",
    sources: [
      {
        label: 'Arrêté du 25 avril 2012, annexe 2, version en vigueur depuis le 3 avril 2026',
        url: 'https://www.legifrance.gouv.fr/loda/id/JORFTEXT000025837392',
      },
    ],
  },
  {
    id: 'sante',
    title: 'Santé et soins',
    rules: [
      "L'admission d'un mineur demande un document sur ses vaccinations obligatoires et des renseignements médicaux, transmis de façon confidentielle.",
      'Une personne désignée par le directeur assure le suivi sanitaire.',
      'Un registre des soins donnés aux mineurs est tenu.',
      "Pas de médicament sans ordonnance. Les médicaments restent dans leur emballage d'origine, au nom de l'enfant, dans un contenant fermé à clef (sauf cas particulier).",
      "Le directeur dispose d'un moyen d'alerter rapidement les secours et de la liste des contacts d'urgence.",
    ],
    sources: [
      CASF_GENERAL,
      {
        label: 'Instruction n° 03-020 JS, Bulletin officiel n° 8 du 20 février 2003',
        url: 'https://www.education.gouv.fr/botexte/bo030220/MENJ0300290J.htm',
      },
    ],
  },
  {
    id: 'accident',
    title: 'Accident ou événement grave',
    rules: [
      "L'organisateur informe sans délai le préfet du département de tout accident grave et de toute situation présentant des risques graves pour la santé ou la sécurité des mineurs. En pratique, cela passe par le service jeunesse du département (SDJES).",
      'Il informe aussi sans délai les responsables légaux de tout accident ou maladie de leur enfant.',
    ],
    sources: [CASF_GENERAL],
  },
  {
    id: 'hebergement',
    title: 'Séjours avec hébergement',
    rules: [
      'Chaque mineur a un couchage individuel.',
      'Les filles et les garçons de plus de 6 ans dorment dans des lieux séparés.',
      "Un lieu permet d'isoler les malades.",
    ],
    sources: [CASF_GENERAL],
  },
];
