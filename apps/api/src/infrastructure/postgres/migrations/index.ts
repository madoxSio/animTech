import initial from './001-initial.js';
import messages from './002-messages.js';

export const migrations: readonly { name: string; sql: string }[] = [
  { name: '001-initial', sql: initial },
  { name: '002-messages', sql: messages },
];
