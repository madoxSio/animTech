import initial from './001-initial.js';

export const migrations: readonly { name: string; sql: string }[] = [{ name: '001-initial', sql: initial }];
