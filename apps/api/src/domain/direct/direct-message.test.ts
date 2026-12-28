import { describe, expect, it } from 'vitest';
import { MAX_MESSAGE_LENGTH } from '../chat/message.js';
import { createDirectMessage } from './direct-message.js';

const base = { id: 'd1', fromId: 'l', toId: 'k', content: ' Salut ', sentAt: new Date() };

describe('createDirectMessage', () => {
  it('nettoie le texte', () => {
    expect(createDirectMessage(base)).toEqual({ ok: true, value: { ...base, content: 'Salut' } });
  });

  it('refuse un message à soi-même, vide ou trop long', () => {
    expect(createDirectMessage({ ...base, toId: 'l' })).toEqual({ ok: false, error: 'CANNOT_MESSAGE_SELF' });
    expect(createDirectMessage({ ...base, content: '  ' })).toEqual({ ok: false, error: 'EMPTY_MESSAGE' });
    expect(createDirectMessage({ ...base, content: 'a'.repeat(MAX_MESSAGE_LENGTH + 1) })).toEqual({
      ok: false,
      error: 'MESSAGE_TOO_LONG',
    });
  });
});
