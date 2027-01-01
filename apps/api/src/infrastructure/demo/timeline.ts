import { addDays, parisDay, weekStartOf } from '../../domain/planning/week.js';

const HOUR = 60 * 60 * 1000;

export function parisTime(day: string, time: string): Date {
  const utc = new Date(`${day}T${time}:00Z`);
  const shown = new Date(`${utc.toLocaleString('sv-SE', { timeZone: 'Europe/Paris' }).replace(' ', 'T')}Z`);
  return new Date(2 * utc.getTime() - shown.getTime());
}

/** Toutes les dates de la démo partent du jour du chargement. */
export class Timeline {
  constructor(readonly now: Date) {}

  week(offset: number): string {
    return addDays(weekStartOf(parisDay(this.now)), offset * 7);
  }

  inWeek(offset: number, weekday: number, time: string): Date {
    return parisTime(addDays(this.week(offset), weekday), time);
  }

  hoursAgo(hours: number): Date {
    return new Date(this.now.getTime() - hours * HOUR);
  }

  daysAgo(days: number, time: string): Date {
    return parisTime(addDays(parisDay(this.now), -Math.max(1, days)), time);
  }

  workdayAgo(days: number, time: string): Date {
    const date = this.daysAgo(days, time);
    const weekend = { 0: 2, 6: 1 }[new Date(`${parisDay(date)}T00:00:00Z`).getUTCDay()] ?? 0;
    return weekend ? this.daysAgo(days + weekend, time) : date;
  }
}
