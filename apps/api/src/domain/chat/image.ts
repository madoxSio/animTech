import { type Result, fail, ok } from '../shared/result.js';

export const MAX_IMAGE_BYTES = 1_000_000;

export type ImageMime = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';
export type ImageError = 'IMAGE_EMPTY' | 'IMAGE_TOO_LARGE' | 'IMAGE_TYPE_NOT_ALLOWED';

export interface MessageImage {
  readonly mime: ImageMime;
  readonly size: number;
}

const startsWith = (bytes: Uint8Array, signature: readonly number[], offset = 0) =>
  signature.every((byte, i) => bytes[offset + i] === byte);

export function detectImageType(bytes: Uint8Array): ImageMime | null {
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (startsWith(bytes, [0x47, 0x49, 0x46, 0x38])) return 'image/gif';
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8))
    return 'image/webp';
  return null;
}

export function inspectImage(bytes: Uint8Array): Result<MessageImage, ImageError> {
  if (bytes.length === 0) return fail('IMAGE_EMPTY');
  if (bytes.length > MAX_IMAGE_BYTES) return fail('IMAGE_TOO_LARGE');
  const mime = detectImageType(bytes);
  if (!mime) return fail('IMAGE_TYPE_NOT_ALLOWED');
  return ok({ mime, size: bytes.length });
}
