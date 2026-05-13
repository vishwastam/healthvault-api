import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { existsSync } from 'fs';
import { join } from 'path';

type StorageMode = 'stub' | 'local' | 's3';

@Injectable()
export class S3Service {
  private mode: StorageMode;

  constructor(private config: ConfigService) {
    if (config.get('USE_LOCAL_STORAGE') === 'true') this.mode = 'local';
    else if (config.get('USE_STUB_S3') === 'true') this.mode = 'stub';
    else this.mode = 's3';
  }

  async getPresignedUploadUrl(key: string, mimeType: string): Promise<string> {
    if (this.mode === 'local') {
      console.log(`[LOCAL] Upload URL for key=${key}`);
      return `http://localhost:3000/api/local-uploads/${key}`;
    }
    if (this.mode === 'stub') {
      console.log(`[STUB S3] Presigned URL for key=${key}`);
      return `http://localhost:3000/stub-s3/${encodeURIComponent(key)}`;
    }
    // TODO: real AWS SDK presigned PUT
    // const client = new S3Client({ region: this.config.get('AWS_REGION') });
    // const command = new PutObjectCommand({ Bucket: this.config.get('S3_BUCKET'), Key: key, ContentType: mimeType });
    // return getSignedUrl(client, command, { expiresIn: 900 });
    throw new Error('AWS S3 not configured.');
  }

  async objectExists(key: string): Promise<boolean> {
    if (this.mode === 'local') {
      const filePath = join(process.cwd(), 'uploads', key);
      return existsSync(filePath);
    }
    if (this.mode === 'stub') {
      console.log(`[STUB S3] HEAD check for key=${key} → true`);
      return true;
    }
    // TODO: real HeadObjectCommand check
    return false;
  }

  getSignedDownloadUrl(key: string): string {
    if (this.mode === 'local') return `http://localhost:3000/api/local-uploads/${key}`;
    if (this.mode === 'stub') return `http://localhost:3000/stub-s3/${encodeURIComponent(key)}`;
    // TODO: real AWS SDK presigned GET
    throw new Error('AWS S3 not configured.');
  }
}
