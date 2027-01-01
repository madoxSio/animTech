import type { SaveChildRequest } from '@animtech/shared';

export const GUARDIAN_SLOTS = [0, 1] as const;
export const PICKUP_SLOTS = [0, 1, 2] as const;

export function readChildForm(form: FormData): SaveChildRequest {
  const text = (name: string) => String(form.get(name) ?? '').trim();
  const answer = (name: string) => (text(name) === '' ? null : text(name) === 'yes');
  const sex = text('sex');

  return {
    firstName: text('firstName'),
    lastName: text('lastName'),
    birthDate: text('birthDate'),
    record: {
      sex: sex === 'F' || sex === 'M' ? sex : null,
      birthPlace: text('birthPlace'),
      school: text('school'),
      schoolClass: text('schoolClass'),
      guardians: GUARDIAN_SLOTS.map((i) => ({
        lastName: text(`guardian${i}.lastName`),
        firstName: text(`guardian${i}.firstName`),
        email: text(`guardian${i}.email`),
        mobilePhone: text(`guardian${i}.mobilePhone`),
        homePhone: text(`guardian${i}.homePhone`),
        address: text(`guardian${i}.address`),
        postalCode: text(`guardian${i}.postalCode`),
        city: text(`guardian${i}.city`),
      })),
      pickupPersons: PICKUP_SLOTS.map((i) => ({
        lastName: text(`pickup${i}.lastName`),
        firstName: text(`pickup${i}.firstName`),
        phone: text(`pickup${i}.phone`),
        relationship: text(`pickup${i}.relationship`),
      })),
      insurance: { company: text('insurer'), policyNumber: text('policyNumber') },
      health: {
        allergies: text('allergies'),
        treatment: text('treatment'),
        diet: text('diet'),
        instructions: text('instructions'),
        hasCarePlan: answer('hasCarePlan'),
        doctorName: text('doctorName'),
        doctorPhone: text('doctorPhone'),
      },
      permissions: {
        leavesAlone: answer('leavesAlone'),
        photos: answer('photos'),
        emergencyCare: answer('emergencyCare'),
      },
    },
  };
}
