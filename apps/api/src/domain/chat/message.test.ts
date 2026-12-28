import { describe, expect, it } from 'vitest';
import { createMessage, MAX_MESSAGE_LENGTH } from './message.js';

const base = { id: 'm1', roomId: 'r1', authorId: 'u1', sentAt: new Date() };

describe('createMessage', () => {
  it('nettoie les espaces autour du texte', () => {
    const result = createMessage({ ...base, content: '  RDV 8h devant le bus  ' });
    expect(result.ok && result.value.content).toBe('RDV 8h devant le bus');
  });

  it('refuse un message vide', () => {
    expect(createMessage({ ...base, content: '   ' })).toEqual({ ok: false, error: 'EMPTY_MESSAGE' });
  });

  it('refuse un message trop long', () => {
    const content = 'a'.repeat(MAX_MESSAGE_LENGTH + 1);
    expect(createMessage({ ...base, content })).toEqual({ ok: false, error: 'MESSAGE_TOO_LONG' });
  });
});
