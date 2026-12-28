import { describe, expect, it } from 'vitest';
import { MAX_NOTIFICATION_TEXT, createNotification } from './notification.js';

describe('createNotification', () => {
  const base = { id: 'n1', userId: 'u1', kind: 'message' as const, link: '/', createdAt: new Date() };

  it('crée une notification non lue', () => {
    expect(createNotification({ ...base, text: 'Salut' }).readAt).toBeNull();
  });

  it('raccourcit un texte trop long', () => {
    const { text } = createNotification({ ...base, text: 'x'.repeat(500) });
    expect(text).toHaveLength(MAX_NOTIFICATION_TEXT);
    expect(text.endsWith('…')).toBe(true);
  });
});
