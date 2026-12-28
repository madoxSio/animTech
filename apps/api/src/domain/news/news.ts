import { type Result, fail, ok } from '../shared/result.js';

export const MAX_TITLE_LENGTH = 120;
export const MAX_BODY_LENGTH = 2000;

export type NewsError = 'EMPTY_TITLE' | 'TITLE_TOO_LONG' | 'EMPTY_BODY' | 'BODY_TOO_LONG';

export interface News {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly authorId: string;
  readonly publishedAt: Date;
}

export function createNews(input: News): Result<News, NewsError> {
  const title = input.title.trim();
  const body = input.body.trim();
  if (title.length === 0) return fail('EMPTY_TITLE');
  if (title.length > MAX_TITLE_LENGTH) return fail('TITLE_TOO_LONG');
  if (body.length === 0) return fail('EMPTY_BODY');
  if (body.length > MAX_BODY_LENGTH) return fail('BODY_TOO_LONG');
  return ok({ ...input, title, body });
}
