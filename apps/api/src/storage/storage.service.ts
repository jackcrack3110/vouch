import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/**
 * Cloudflare R2 (S3-compatible) storage.
 * - photos: public objects served via the R2/CDN public base URL.
 * - selfies: private; admins view via short-lived signed GET urls, and the
 *   raw object is deleted after the verification decision (DPDP minimization).
 */
@Injectable()
export class StorageService {
  private readonly client: S3Client;
  private readonly bucket = process.env.R2_BUCKET ?? '';
  private readonly publicBase = process.env.R2_PUBLIC_BASE_URL ?? '';

  constructor() {
    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${process.env.R2_ACCOUNT_ID ?? 'unset'}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID ?? '',
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? '',
      },
    });
  }

  buildKey(kind: 'photo' | 'selfie', userId: string, contentType: string): string {
    const ext = EXT[contentType] ?? 'bin';
    return `${kind}s/${userId}/${randomUUID()}.${ext}`;
  }

  presignPut(key: string, contentType: string): Promise<string> {
    return getSignedUrl(
      this.client,
      new PutObjectCommand({ Bucket: this.bucket, Key: key, ContentType: contentType }),
      { expiresIn: 600 },
    );
  }

  private get configured(): boolean {
    const id = process.env.R2_ACCOUNT_ID;
    const key = process.env.R2_ACCESS_KEY_ID;
    // treat unset OR placeholder (<...>) values as "not configured"
    return !!id && !!key && !id.includes('<') && !key.includes('<');
  }

  presignGet(key: string): Promise<string | null> {
    if (!this.configured) return Promise.resolve(null); // R2 not set up yet
    return getSignedUrl(this.client, new GetObjectCommand({ Bucket: this.bucket, Key: key }), {
      expiresIn: 600,
    });
  }

  publicUrl(key: string): string {
    return `${this.publicBase}/${key}`;
  }

  async deleteObject(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}
