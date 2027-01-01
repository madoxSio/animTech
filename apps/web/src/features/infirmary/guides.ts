export interface Guide {
  id: string;
  title: string;
  audience: string;
  urgent: string;
  steps: { title: string; text: string }[];
  sources: string;
}

export const GUIDES: Guide[] = [
  {
    id: 'choc-tete',
    title: 'Choc à la tête',
    audience: '6-11 ans',
    urgent:
      'Perte de connaissance, somnolence, agitation, vomissements, maux de tête qui durent ou douleur au cou : ne le déplace pas et appelle le 15 immédiatement.',
    steps: [
      {
        title: 'Rester calme et installer l’enfant',
        text: 'S’il est à terre, a mal au cou ou présente un signe d’urgence, ne le bouge pas. S’il s’est relevé et va bien, assieds-le au calme, sans mouvement brusque.',
      },
      {
        title: 'Appeler le 15',
        text: 'Demande un avis médical au SAMU et suis ses consignes.',
      },
      {
        title: 'Surveiller en continu',
        text: 'Ne le laisse jamais seul. Surveille sa conscience, les nausées et la somnolence. Ne lui donne rien à boire ni à manger.',
      },
      {
        title: 'Transmettre l’information',
        text: 'Préviens tout de suite la direction et la famille, puis note le soin dans le carnet. Des signes peuvent apparaître plus tard : dis-le à la famille.',
      },
    ],
    sources:
      'D’après le livret de bobologie de terrain, complété avec les recommandations Premiers secours citoyen (fiche Traumatisme) et une fiche école de l’académie de Strasbourg.',
  },
];
