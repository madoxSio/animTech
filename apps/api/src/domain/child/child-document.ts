import { detectImageType } from '../chat/image.js';
import { type Result, fail, ok } from '../shared/result.js';

export const MAX_DOCUMENT_BYTES = 3_000_000;
export const MAX_DOCUMENTS_PER_CHILD = 8;
const MAX_FILE_NAME_LENGTH = 120;

export type DocumentKind = 'vaccines' | 'insurance' | 'family_quotient' | 'photo';
export type DocumentMime = 'application/pdf' | 'image/png' | 'image/jpeg' | 'image/webp';
export type DocumentError = 'DOCUMENT_EMPTY' | 'DOCUMENT_TOO_LARGE' | 'DOCUMENT_TYPE_NOT_ALLOWED';

export interface ChildDocument {
  readonly id: string;
  readonly childId: string;
  readonly kind: DocumentKind;
  readonly fileName: string;
  readonly mime: DocumentMime;
  readonly size: number;
  readonly uploadedBy: string;
  readonly uploadedAt: Date;
}

const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d];

function detectDocumentType(bytes: Uint8Array): DocumentMime | null {
  if (PDF_SIGNATURE.every((byte, i) => bytes[i] === byte)) return 'application/pdf';
  const image = detectImageType(bytes);
  return image === 'image/gif' ? null : image;
}

export function createDocument(
  input: Omit<ChildDocument, 'mime' | 'size'>,
  bytes: Uint8Array,
): Result<ChildDocument, DocumentError> {
  if (bytes.length === 0) return fail('DOCUMENT_EMPTY');
  if (bytes.length > MAX_DOCUMENT_BYTES) return fail('DOCUMENT_TOO_LARGE');
  const mime = detectDocumentType(bytes);
  if (!mime) return fail('DOCUMENT_TYPE_NOT_ALLOWED');
  const fileName = input.fileName.trim().slice(0, MAX_FILE_NAME_LENGTH) || 'document';
  return ok({ ...input, fileName, mime, size: bytes.length });
}
