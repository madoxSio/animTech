const MESSAGES: Record<string, string> = {
  INTERNAL_ERROR: 'Erreur du serveur, réessaie.',
  TIMEOUT: 'Le serveur ne répond pas, réessaie.',
  INVALID_PAYLOAD: 'Données invalides.',
  NOT_IN_ROOM: "Tu n'es plus dans ce salon.",
  ROOM_NOT_FOUND: 'Ce salon n’existe pas.',
  EMPTY_MESSAGE: 'Le message est vide.',
  MESSAGE_TOO_LONG: 'Le message est trop long.',
  ACTIVITY_NOT_FOUND: 'Activité introuvable.',
  CHILD_NOT_FOUND: 'Jeune introuvable.',
  ACTIVITY_CLOSED: 'Les inscriptions sont closes.',
  ACTIVITY_FULL: 'Complet : plus aucune place.',
  ALREADY_ENROLLED: 'Ce jeune est déjà inscrit.',
  NOT_ENROLLED: "Ce jeune n'est pas inscrit.",
  SCHEDULE_CONFLICT: 'Ce jeune est déjà inscrit sur une activité au même moment.',
  ROOM_BANNED: 'Tu as été exclu(e) de ce salon par la direction.',
  FORBIDDEN: 'Action réservée à la direction.',
  CANNOT_KICK_SELF: 'Tu ne peux pas t’exclure toi-même.',
  CANNOT_KICK_DIRECTION: 'On ne peut pas exclure un membre de la direction.',
  USER_NOT_FOUND: 'Utilisateur introuvable.',
  CANNOT_MESSAGE_SELF: 'Tu ne peux pas t’écrire à toi-même.',
  IMAGE_EMPTY: 'Cette image est vide.',
  IMAGE_TOO_LARGE: 'Image trop lourde : 1 Mo maximum.',
  IMAGE_TYPE_NOT_ALLOWED: 'Format refusé : PNG, JPEG, WebP ou GIF uniquement.',
  SUPERVISION_RATIO_EXCEEDED: "Taux d'encadrement dépassé : il faut un animateur de plus.",
};

export const errorMessage = (code: string) => MESSAGES[code] ?? 'Action impossible.';

export class SocketError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}
