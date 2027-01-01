export const NOTIFICATION_KINDS = [
  'message',
  'enrollment',
  'news',
  'moderation',
  'planning',
  'infirmary',
] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export const MAX_NOTIFICATION_TEXT = 140;

export interface Notification {
  readonly id: string;
  readonly userId: string;
  readonly kind: NotificationKind;
  readonly text: string;
  readonly link: string;
  readonly createdAt: Date;
  readonly readAt: Date | null;
}

export function createNotification(input: Omit<Notification, 'readAt'>): Notification {
  const text =
    input.text.length > MAX_NOTIFICATION_TEXT
      ? `${input.text.slice(0, MAX_NOTIFICATION_TEXT - 1)}…`
      : input.text;
  return { ...input, text, readAt: null };
}
