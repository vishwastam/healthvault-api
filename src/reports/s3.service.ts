import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class S3Service {
  private useStub: boolean;

  constructor(private config: ConfigService) {
    this.useStub = config.get('USE_STUB_S3') === 'true';
  }

  async getPresignedUploadUrl(key: string, mimeType: string): Promise<string> {
    if (this.useStub) {
      // Return a fake URL; the confirm step will mock the HEAD check too
      console.log(`[STUB S3] Presigned URL for key=${key}`);
      return `http://localhost:3000/stub-s3/${encodeURIComponent(key)}`;
    }

    // TODO: swap in real AWS SDK when USE_STUB_S3=false
    // const { S3Client } = require('@aws-sdk/client-s3');
    // const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
    // const { PutObjectCommand } = require('@aws-sdk/client-s3');
    // const client = new S3Client({ region: this.config.get('AWS_REGION') });
    // const command = new PutObjectCommand({
    //   Bucket: this.config.get('S3_BUCKET'), Key: key, ContentType: mimeType,
    // });
    // return getSignedUrl(client, command, { expiresIn: 900 });
    throw new Error('AWS S3 not configured. Set USE_STUB_S3=true for dev.');
  }

  async objectExists(key: string): Promise<boolean> {
    if (this.useStub) {
      console.log(`[STUB S3] HEAD check for key=${key} → true`);
      return true; // Always "exists" in stub mode
    }
    // TODO: real HeadObjectCommand check
    return false;
  }
}
