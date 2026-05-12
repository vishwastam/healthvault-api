import { User } from '../common/store';
import { GetUploadUrlDto, ConfirmUploadDto } from './reports.dto';
import { S3Service } from './s3.service';
import { UsersService } from '../users/users.service';
export declare class ReportsService {
    private s3;
    private users;
    constructor(s3: S3Service, users: UsersService);
    getUploadUrl(user: User, dto: GetUploadUrlDto): Promise<{
        uploadUrl: string;
        reportId: string;
    }>;
    confirmUpload(user: User, reportId: string, dto: ConfirmUploadDto): Promise<{
        reportId: string;
        memberId: string;
        status: "pending" | "active" | "deleted";
        fileName: string;
        mimeType: string;
        fileSizeBytes: number;
        testDate: string;
        labName: string;
        city: string;
        category: string;
        notes?: string;
        uploadedAt: Date;
        deletedAt?: Date;
    }>;
    getReports(user: User, memberId: string, category?: string, page?: number, limit?: number): {
        reports: {
            reportId: string;
            memberId: string;
            status: "pending" | "active" | "deleted";
            fileName: string;
            mimeType: string;
            fileSizeBytes: number;
            testDate: string;
            labName: string;
            city: string;
            category: string;
            notes?: string;
            uploadedAt: Date;
            deletedAt?: Date;
        }[];
        total: number;
        page: number;
        limit: number;
    };
    getReport(user: User, reportId: string): {
        signedUrl: string;
        reportId: string;
        memberId: string;
        status: "pending" | "active" | "deleted";
        fileName: string;
        mimeType: string;
        fileSizeBytes: number;
        testDate: string;
        labName: string;
        city: string;
        category: string;
        notes?: string;
        uploadedAt: Date;
        deletedAt?: Date;
    };
    deleteReport(user: User, reportId: string): {
        success: boolean;
    };
    private safeReport;
}
