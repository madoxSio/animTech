import { MAX_MESSAGE_LENGTH } from '../chat/message.js';
import { type Result, fail, ok } from '../shared/result.js';

export type DirectMessageError = 'EMPTY_MESSAGE' | 'MESSAGE_TOO_LONG' | 'CANNOT_MESSAGE_SELF';

export interface DirectMessage {
  readonly id: string;
  readonly fromId: string;
  readonly toId: string;
  readonly content: string;
  readonly sentAt: Date;
}

export function createDirectMessage(input: DirectMessage): Result<DirectMessage, DirectMessageError> {
  if (input.fromId === input.toId) return fail('CANNOT_MESSAGE_SELF');
  const content = input.content.trim();
  if (content.length === 0) return fail('EMPTY_MESSAGE');
  if (content.length > MAX_MESSAGE_LENGTH) return fail('MESSAGE_TOO_LONG');
  return ok({ ...input, content });
}
