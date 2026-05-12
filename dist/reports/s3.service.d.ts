import { ConfigService } from '@nestjs/config';
export declare class S3Service {
    private config;
    private useStub;
    constructor(config: ConfigService);
    getPresignedUploadUrl(key: string, mimeType: string): Promise<string>;
    objectExists(key: string): Promise<boolean>;
}
