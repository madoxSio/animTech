import type { MissingItem } from '@animtech/shared';
import type { DocumentKind } from '@animtech/shared/limits';

export const DOCUMENT_LABELS: Record<DocumentKind, string> = {
  vaccines: 'Vaccins (copie du carnet de santé)',
  insurance: "Attestation d'assurance",
  family_quotient: 'Calcul du quotient familial',
  photo: "Photo d'identité",
};

export const MISSING_LABELS: Record<MissingItem, string> = {
  guardian: 'Responsable légal',
  vaccines: 'Vaccins',
  insurance: 'Assurance',
  family_quotient: 'Quotient familial',
  photo: 'Photo',
};

export const ERRORS: Record<string, string> = {
  INVALID_BODY: 'Un champ est mal rempli : vérifie la date et les adresses email.',
  NAME_REQUIRED: 'Le nom et le prénom sont obligatoires.',
  AGE_OUT_OF_RANGE: 'La date de naissance doit correspondre à un âge de 2 à 17 ans.',
  GUARDIAN_INCOMPLETE: 'Chaque responsable a besoin d’un nom et d’un numéro de téléphone.',
  PICKUP_INCOMPLETE: 'Chaque personne autorisée a besoin d’un nom et d’un numéro de téléphone.',
  FORBIDDEN: 'Action réservée à la direction.',
  CHILD_NOT_FOUND: 'Jeune introuvable.',
  DOCUMENT_EMPTY: 'Ce fichier est vide.',
  DOCUMENT_TOO_LARGE: 'Fichier trop lourd : 3 Mo maximum.',
  DOCUMENT_TYPE_NOT_ALLOWED: 'Format refusé : PDF, JPEG, PNG ou WebP uniquement.',
  TOO_MANY_DOCUMENTS: 'Cette fiche a déjà 8 pièces jointes, le maximum.',
};
