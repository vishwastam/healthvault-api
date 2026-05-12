import { ReportsService } from './reports.service';
import { GetUploadUrlDto, ConfirmUploadDto } from './reports.dto';
import type { User } from '../common/store';
export declare class ReportsController {
    private reportsService;
    constructor(reportsService: ReportsService);
    getUploadUrl(user: User, dto: GetUploadUrlDto): Promise<{
        uploadUrl: string;
        reportId: string;
    }>;
    confirmUpload(user: User, id: string, dto: ConfirmUploadDto): Promise<{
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
    getReport(user: User, id: string): {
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
    deleteReport(user: User, id: string): {
        success: boolean;
    };
}
