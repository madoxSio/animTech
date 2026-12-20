export const CHILDREN_PER_ADULT_UNDER_6 = 8;
export const CHILDREN_PER_ADULT_FROM_6 = 12;

export function requiredStaff(ages: readonly number[]): number {
  const under6 = ages.filter((a) => a < 6).length;
  const from6 = ages.length - under6;
  return Math.ceil(under6 / CHILDREN_PER_ADULT_UNDER_6 + from6 / CHILDREN_PER_ADULT_FROM_6);
}
