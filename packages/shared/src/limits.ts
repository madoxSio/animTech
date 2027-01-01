export const MAX_IMAGE_BYTES = 1_000_000;
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const;

export const FOLLOW_UP_KINDS = ['samu_called', 'firefighters_came', 'family_informed', 'note'] as const;
export const MAX_CARE_TEXT = 1000;
export const MAX_MEDICATION_LENGTH = 120;
export const MAX_INFIRMARY_INFO_LENGTH = 200;

export const MAX_DOCUMENT_BYTES = 3_000_000;
export const MAX_DOCUMENTS_PER_CHILD = 8;
export const DOCUMENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'] as const;
export const DOCUMENT_KINDS = ['vaccines', 'insurance', 'family_quotient', 'photo'] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];
