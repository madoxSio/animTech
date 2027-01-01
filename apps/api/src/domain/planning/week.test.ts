import { describe, expect, it } from 'vitest';
import { addDays, isInWeek, isWeekStart, weekStartOf } from './week.js';

describe('semaine', () => {
  it('commence un lundi', () => {
    expect(isWeekStart('2027-01-04')).toBe(true);
    expect(isWeekStart('2027-01-05')).toBe(false);
    expect(isWeekStart('2027-02-31')).toBe(false);
    expect(isWeekStart('lundi')).toBe(false);
  });

  it('retrouve le lundi, y compris depuis un dimanche et au changement d’année', () => {
    expect(weekStartOf('2027-01-04')).toBe('2027-01-04');
    expect(weekStartOf('2027-01-03')).toBe('2026-12-28');
  });

  it('va du lundi au dimanche inclus', () => {
    expect(addDays('2026-12-28', 7)).toBe('2027-01-04');
    expect(isInWeek('2027-01-03', '2026-12-28')).toBe(true);
    expect(isInWeek('2027-01-04', '2026-12-28')).toBe(false);
  });
});
