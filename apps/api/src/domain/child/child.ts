export interface Child {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly birthDate: Date;
}

export function ageAt(child: Child, date: Date): number {
  const b = child.birthDate;
  let age = date.getUTCFullYear() - b.getUTCFullYear();
  const birthdayPassed =
    date.getUTCMonth() > b.getUTCMonth() ||
    (date.getUTCMonth() === b.getUTCMonth() && date.getUTCDate() >= b.getUTCDate());
  if (!birthdayPassed) age -= 1;
  return age;
}
