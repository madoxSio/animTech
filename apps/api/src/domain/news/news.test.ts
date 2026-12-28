import { describe, expect, it } from 'vitest';
import { MAX_TITLE_LENGTH, createNews } from './news.js';

const base = { id: 'n1', authorId: 'u1', publishedAt: new Date('2027-03-01T08:00:00Z') };

describe('createNews', () => {
  it('nettoie les espaces et accepte une actu valide', () => {
    const result = createNews({ ...base, title: '  Sortie piscine  ', body: ' Départ 9h ' });
    expect(result).toEqual({ ok: true, value: { ...base, title: 'Sortie piscine', body: 'Départ 9h' } });
  });

  it.each([
    [{ title: ' ', body: 'x' }, 'EMPTY_TITLE'],
    [{ title: 'x'.repeat(MAX_TITLE_LENGTH + 1), body: 'x' }, 'TITLE_TOO_LONG'],
    [{ title: 'x', body: '' }, 'EMPTY_BODY'],
  ])('refuse %o avec %s', (input, error) => {
    expect(createNews({ ...base, ...input })).toEqual({ ok: false, error });
  });
});
