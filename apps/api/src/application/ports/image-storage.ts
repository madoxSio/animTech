import type { ImageMime } from '../../domain/chat/image.js';

export interface StoredImage {
  mime: ImageMime;
  bytes: Uint8Array;
}

export interface ImageStorage {
  put(key: string, image: StoredImage): Promise<void>;
  get(key: string): Promise<StoredImage | null>;
}

export const messageImageKey = (messageId: string) => `messages/${messageId}`;
