import { z } from 'zod';
import type { ActivitySummary } from './activity.js';
import type { ChildOption } from './enrollment.js';
import type { DocumentKind } from './limits.js';

const text = (max = 120) => z.string().trim().max(max);
const answer = z.boolean().nullable();

export const GuardianSchema = z.object({
  lastName: text(),
  firstName: text(),
  email: z.union([z.literal(''), z.email()]),
  mobilePhone: text(30),
  homePhone: text(30),
  address: text(200),
  postalCode: text(10),
  city: text(),
});

export const PickupPersonSchema = z.object({
  lastName: text(),
  firstName: text(),
  phone: text(30),
  relationship: text(60),
});

export const ChildRecordSchema = z.object({
  sex: z.enum(['F', 'M']).nullable(),
  birthPlace: text(),
  school: text(),
  schoolClass: text(60),
  guardians: z.array(GuardianSchema).max(2),
  pickupPersons: z.array(PickupPersonSchema).max(4),
  insurance: z.object({ company: text(), policyNumber: text(60) }),
  health: z.object({
    allergies: text(500),
    treatment: text(500),
    diet: text(200),
    instructions: text(1000),
    hasCarePlan: answer,
    doctorName: text(),
    doctorPhone: text(30),
  }),
  permissions: z.object({ leavesAlone: answer, photos: answer, emergencyCare: answer }),
});

export const SaveChildRequestSchema = z.object({
  firstName: text(60),
  lastName: text(60),
  birthDate: z.iso.date(),
  record: ChildRecordSchema,
});

export type ChildRecordData = z.infer<typeof ChildRecordSchema>;
export type GuardianData = z.infer<typeof GuardianSchema>;
export type PickupPersonData = z.infer<typeof PickupPersonSchema>;
export type SaveChildRequest = z.infer<typeof SaveChildRequestSchema>;

export type MissingItem = 'guardian' | DocumentKind;

export interface ChildListItem extends ChildOption {
  upcomingCount: number;
  missing: MissingItem[];
}

export interface ChildDocumentItem {
  id: string;
  kind: DocumentKind;
  fileName: string;
  size: number;
  uploadedAt: string;
}

export interface ChildFile {
  child: ChildOption & { birthDate: string };
  record: ChildRecordData;
  missing: MissingItem[];
  documents: ChildDocumentItem[] | null;
  upcoming: ActivitySummary[];
  past: ActivitySummary[];
}
