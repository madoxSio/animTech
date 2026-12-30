import type { ImageStorage, StoredImage } from '../application/ports/image-storage.js';

export class InMemoryImageStorage implements ImageStorage {
  readonly stored = new Map<string, StoredImage>();

  async put(key: string, image: StoredImage) {
    this.stored.set(key, image);
  }

  async get(key: string) {
    return this.stored.get(key) ?? null;
  }
}
