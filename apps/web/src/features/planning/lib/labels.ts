import type { AgeGroup, PlanStatus } from '@animtech/shared';

export const AGE_GROUPS: Record<AgeGroup, string> = {
  all: 'Tous les âges',
  '3-5': '3-5 ans',
  '6-11': '6-11 ans',
  '12-17': '12-17 ans',
};

export const STATUS: Record<
  PlanStatus,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  draft: { label: 'Brouillon', variant: 'outline' },
  submitted: { label: 'En attente de validation', variant: 'secondary' },
  approved: { label: 'Validé', variant: 'default' },
  changes_requested: { label: 'À modifier', variant: 'destructive' },
};

const ERRORS: Record<string, string> = {
  EMPTY_TITLE: 'Donne un nom à l’activité.',
  TITLE_TOO_LONG: 'Le nom est trop long (120 caractères max).',
  LOCATION_TOO_LONG: 'Le lieu est trop long (80 caractères max).',
  NOTES_TOO_LONG: 'Les notes sont trop longues (500 caractères max).',
  INVALID_TIME: 'L’heure de fin doit être après l’heure de début.',
  SLOT_OVERLAP: 'Ce créneau en chevauche un autre de ton planning.',
  TOO_MANY_ITEMS: 'Le planning est plein (60 créneaux max).',
  EMPTY_PLAN: 'Ajoute au moins un créneau avant d’envoyer.',
  EMPTY_COMMENT: 'Explique ce qu’il faut modifier.',
  COMMENT_TOO_LONG: 'Le message est trop long (500 caractères max).',
  STALE_VERSION: 'Le planning vient de changer. Vérifie la nouvelle version, puis recommence.',
  NOT_EDITABLE: 'Ce planning est déjà envoyé, il n’est plus modifiable.',
  NOT_SUBMITTED: 'La direction a déjà répondu à ce planning.',
  NOT_REVIEWABLE: 'L’animateur a repris ce planning entre-temps.',
};

export const planError = (code: string | undefined) => (code && ERRORS[code]) ?? 'Action impossible.';
