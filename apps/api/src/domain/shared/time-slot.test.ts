import { describe, expect, it } from 'vitest';
import { TimeSlot } from './time-slot.js';

const slot = (s: string, e: string) =>
  TimeSlot.create(new Date(`2027-03-06T${s}Z`), new Date(`2027-03-06T${e}Z`));

describe('TimeSlot', () => {
  it('détecte un chevauchement', () => {
    expect(slot('09:00', '12:00').overlaps(slot('11:00', '13:00'))).toBe(true);
  });
  it('deux créneaux bout à bout ne se chevauchent pas', () => {
    expect(slot('09:00', '12:00').overlaps(slot('12:00', '13:00'))).toBe(false);
  });
  it('refuse un créneau qui finit avant de commencer', () => {
    expect(() => slot('12:00', '09:00')).toThrow(RangeError);
  });
});
