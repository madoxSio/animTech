import { HttpError } from '@/lib/api/client';

const ERRORS: Record<string, string> = {
  IN_THE_FUTURE: 'L’heure du soin est dans le futur.',
  EMPTY_CIRCUMSTANCES: 'Indique ce qui s’est passé.',
  EMPTY_CARE: 'Indique les soins prodigués.',
  EMPTY_MEDICATION: 'Indique le nom du médicament.',
  EMPTY_NOTE: 'La note est vide.',
  TEXT_TOO_LONG: 'Le texte est trop long.',
  MEDICATION_WITHOUT_PAI:
    'Aucun médicament sans PAI valide et ordonnance. En cas de doute, appelle le 15 et la famille.',
  CHILD_NOT_FOUND: 'Ce jeune n’existe plus.',
  RECORD_NOT_FOUND: 'Ce passage n’est plus accessible.',
};

export function infirmaryError(error: unknown): string {
  const code = error instanceof HttpError ? error.body?.error : undefined;
  return (code && ERRORS[code]) ?? 'Enregistrement impossible. Vérifie la connexion et réessaie.';
}
