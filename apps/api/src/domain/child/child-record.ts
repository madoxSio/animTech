import { type Result, fail, ok } from '../shared/result.js';
import { type Child, ageAt } from './child.js';
import type { DocumentKind } from './child-document.js';

export const MIN_AGE = 2;
export const MAX_AGE = 17;

export interface Guardian {
  readonly lastName: string;
  readonly firstName: string;
  readonly email: string;
  readonly mobilePhone: string;
  readonly homePhone: string;
  readonly address: string;
  readonly postalCode: string;
  readonly city: string;
}

export interface PickupPerson {
  readonly lastName: string;
  readonly firstName: string;
  readonly phone: string;
  readonly relationship: string;
}

export interface ChildRecord {
  readonly sex: 'F' | 'M' | null;
  readonly birthPlace: string;
  readonly school: string;
  readonly schoolClass: string;
  readonly guardians: readonly Guardian[];
  readonly pickupPersons: readonly PickupPerson[];
  readonly insurance: { readonly company: string; readonly policyNumber: string };
  readonly health: {
    readonly allergies: string;
    readonly treatment: string;
    readonly diet: string;
    readonly instructions: string;
    readonly hasCarePlan: boolean | null;
    readonly doctorName: string;
    readonly doctorPhone: string;
  };
  readonly permissions: {
    readonly leavesAlone: boolean | null;
    readonly photos: boolean | null;
    readonly emergencyCare: boolean | null;
  };
}

export const EMPTY_RECORD: ChildRecord = {
  sex: null,
  birthPlace: '',
  school: '',
  schoolClass: '',
  guardians: [],
  pickupPersons: [],
  insurance: { company: '', policyNumber: '' },
  health: {
    allergies: '',
    treatment: '',
    diet: '',
    instructions: '',
    hasCarePlan: null,
    doctorName: '',
    doctorPhone: '',
  },
  permissions: { leavesAlone: null, photos: null, emergencyCare: null },
};

export type ChildError = 'NAME_REQUIRED' | 'AGE_OUT_OF_RANGE' | 'GUARDIAN_INCOMPLETE' | 'PICKUP_INCOMPLETE';

const isBlank = (entry: object) => Object.values(entry).every((v) => v === '');

export function registerChild(
  input: Child,
  record: ChildRecord,
  now: Date,
): Result<{ child: Child; record: ChildRecord }, ChildError> {
  const child = { ...input, firstName: input.firstName.trim(), lastName: input.lastName.trim() };
  if (!child.firstName || !child.lastName) return fail('NAME_REQUIRED');
  const age = ageAt(child, now);
  if (age < MIN_AGE || age > MAX_AGE) return fail('AGE_OUT_OF_RANGE');

  const guardians = record.guardians.filter((g) => !isBlank(g));
  if (guardians.some((g) => !g.lastName || !(g.mobilePhone || g.homePhone)))
    return fail('GUARDIAN_INCOMPLETE');
  const pickupPersons = record.pickupPersons.filter((p) => !isBlank(p));
  if (pickupPersons.some((p) => !p.lastName || !p.phone)) return fail('PICKUP_INCOMPLETE');

  return ok({ child, record: { ...record, guardians, pickupPersons } });
}

export type MissingItem = 'guardian' | DocumentKind;

export const REQUIRED_DOCUMENTS: readonly DocumentKind[] = [
  'vaccines',
  'insurance',
  'family_quotient',
  'photo',
];

export function missingItems(record: ChildRecord, provided: readonly DocumentKind[]): MissingItem[] {
  const documents = REQUIRED_DOCUMENTS.filter((kind) => !provided.includes(kind));
  return record.guardians.length === 0 ? ['guardian', ...documents] : documents;
}

export const withoutAdministrativeData = (record: ChildRecord): ChildRecord => ({
  ...record,
  birthPlace: '',
  insurance: { company: '', policyNumber: '' },
  guardians: record.guardians.map((g) => ({ ...g, email: '', address: '', postalCode: '', city: '' })),
});
