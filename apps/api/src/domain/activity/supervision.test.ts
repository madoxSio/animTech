import { describe, expect, it } from 'vitest';
import { requiredStaff } from './supervision.js';

describe('requiredStaff', () => {
  it.each([
    [[], 0],
    [Array(12).fill(8), 1],
    [Array(13).fill(8), 2],
    [Array(8).fill(4), 1],
    [Array(9).fill(4), 2],
    [[...Array(4).fill(4), ...Array(6).fill(8)], 1],
    [[...Array(4).fill(4), ...Array(7).fill(8)], 2],
  ])('%j enfants → %i animateur(s)', (ages, expected) => {
    expect(requiredStaff(ages)).toBe(expected);
  });
});
