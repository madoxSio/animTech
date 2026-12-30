import {
  CreateBucketCommand,
  GetObjectCommand,
  HeadBucketCommand,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import type { ImageStorage, StoredImage } from '../../application/ports/image-storage.js';
import { detectImageType } from '../../domain/chat/image.js';

export interface S3Config {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

export class S3ImageStorage implements ImageStorage {
  private constructor(
    private readonly client: S3Client,
    private readonly bucket: string,
  ) {}

  static async connect(config: S3Config): Promise<S3ImageStorage> {
    const client = new S3Client({
      endpoint: config.endpoint,
      region: config.region,
      forcePathStyle: true,
      credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
    });
    try {
      await client.send(new HeadBucketCommand({ Bucket: config.bucket }));
    } catch {
      await client.send(new CreateBucketCommand({ Bucket: config.bucket }));
    }
    return new S3ImageStorage(client, config.bucket);
  }

  async put(key: string, image: StoredImage): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: image.bytes,
        ContentType: image.mime,
      }),
    );
  }

  async get(key: string): Promise<StoredImage | null> {
    try {
      const object = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
      if (!object.Body) return null;
      const bytes = await object.Body.transformToByteArray();
      const mime = detectImageType(bytes);
      return mime ? { mime, bytes } : null;
    } catch (error) {
      if (error instanceof NoSuchKey) return null;
      throw error;
    }
  }

  close(): void {
    this.client.destroy();
  }
}
