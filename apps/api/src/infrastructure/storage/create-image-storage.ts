import type pg from 'pg';
import type { ImageStorage } from '../../application/ports/image-storage.js';
import type { Env } from '../../config/env.js';
import { PgImageStorage } from './pg-image-storage.js';
import { S3ImageStorage } from './s3-image-storage.js';

export async function createImageStorage(env: Env, pool: pg.Pool): Promise<ImageStorage> {
  if (env.IMAGE_STORAGE === 'postgres') return new PgImageStorage(pool);
  return S3ImageStorage.connect({
    endpoint: env.S3_ENDPOINT!,
    region: env.S3_REGION,
    bucket: env.S3_BUCKET,
    accessKeyId: env.S3_ACCESS_KEY_ID!,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
  });
}
