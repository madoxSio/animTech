interface Timed {
  id: string;
  sentAt: string;
}

export const appendUnique = <T extends Timed>(list: T[], item: T): T[] =>
  list.some((m) => m.id === item.id) ? list : [...list, item];

export const mergeById = <T extends Timed>(current: T[], incoming: T[]): T[] =>
  [...incoming.reduce(appendUnique, current)].sort((a, b) => a.sentAt.localeCompare(b.sentAt));
