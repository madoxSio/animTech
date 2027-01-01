const DAY_MS = 24 * 60 * 60 * 1000;

const parisDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const shortDay = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', timeZone: 'UTC' });
const dayMonth = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const longDay = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const longDayYear = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const utc = (day: string) => new Date(`${day}T00:00:00Z`);

export const dayInParis = (iso: string) => parisDay.format(new Date(iso));
export const today = () => parisDay.format(new Date());

export const addDays = (day: string, count: number) =>
  new Date(utc(day).getTime() + count * DAY_MS).toISOString().slice(0, 10);

export const weekStartOf = (day: string) => addDays(day, -((utc(day).getUTCDay() + 6) % 7));

export const weekDays = (weekStart: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

export const formatDay = (day: string) => shortDay.format(utc(day));

export const formatDayMonth = (day: string) => dayMonth.format(utc(day));

export const formatWeek = (weekStart: string) =>
  `${longDay.format(utc(weekStart))} au ${longDayYear.format(utc(addDays(weekStart, 6)))}`;

/** Lundi de la semaine demandée dans l'URL, ou semaine en cours si le paramètre est absent ou faux. */
export function weekFromParam(param: string | string[] | undefined): string {
  const valid =
    typeof param === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(param) && !Number.isNaN(utc(param).getTime());
  return weekStartOf(valid ? param : today());
}
