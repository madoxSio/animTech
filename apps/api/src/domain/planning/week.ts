const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

const parseDay = (day: string): Date | null => {
  if (!ISO_DAY.test(day)) return null;
  const date = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && toDay(date) === day ? date : null;
};

const toDay = (date: Date): string => date.toISOString().slice(0, 10);

export function isWeekStart(day: string): boolean {
  return parseDay(day)?.getUTCDay() === 1;
}

export function addDays(day: string, count: number): string {
  const date = parseDay(day);
  if (!date) throw new RangeError(`Jour invalide : ${day}`);
  return toDay(new Date(date.getTime() + count * DAY_MS));
}

export function isInWeek(day: string, weekStart: string): boolean {
  return parseDay(day) !== null && day >= weekStart && day <= addDays(weekStart, 6);
}

export function weekStartOf(day: string): string {
  const date = parseDay(day);
  if (!date) throw new RangeError(`Jour invalide : ${day}`);
  return addDays(day, -((date.getUTCDay() + 6) % 7));
}

const PARIS_DAY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export const parisDay = (date: Date): string => PARIS_DAY.format(date);

const LONG_DAY = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', day: 'numeric', month: 'long' });

export const weekLabel = (weekStart: string): string =>
  `semaine du ${LONG_DAY.format(new Date(`${weekStart}T00:00:00Z`))}`;
