export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[-'’\s]+/g, ' ')
    .trim();

export function matchesName(person: { firstName: string; lastName: string }, query: string): boolean {
  const name = normalize(`${person.firstName} ${person.lastName}`);
  return normalize(query)
    .split(' ')
    .every((word) => name.includes(word));
}

export const fullName = (person: { firstName: string; lastName: string }) =>
  `${person.firstName} ${person.lastName}`.trim();

export const AGE_GROUPS = [
  { value: 'under6', label: 'Moins de 6 ans', includes: (age: number) => age < 6 },
  { value: '6to11', label: '6-11 ans', includes: (age: number) => age >= 6 && age <= 11 },
  { value: 'from12', label: '12 ans et plus', includes: (age: number) => age >= 12 },
] as const;

export type AgeGroup = (typeof AGE_GROUPS)[number]['value'];

export const inAgeGroup = (age: number, group: AgeGroup | null) =>
  group === null || AGE_GROUPS.find((g) => g.value === group)!.includes(age);
