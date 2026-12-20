import { type Result, fail, ok } from '../shared/result.js';

export const MAX_MESSAGE_LENGTH = 1000;

export type MessageError = 'EMPTY_MESSAGE' | 'MESSAGE_TOO_LONG'

export interface Message {
    readonly id: string;
    readonly roomId: string;
    readonly authorId: string;
    readonly content: string;
    readonly sentAt: Date; 
}

export function createMessage(input: {
    id: string;
    roomId: string;
    authorId: string;
    content: string;
    sentAt: Date;
}) : Result<Message, MessageError> {
    const content = input.content.trim();
    if(content.length > MAX_MESSAGE_LENGTH) return fail('MESSAGE_TOO_LONG');
    if(content.length === 0) return fail('EMPTY_MESSAGE');

    return ok({...input, content});
}