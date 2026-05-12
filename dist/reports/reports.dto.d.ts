export declare const REPORT_CATEGORIES: readonly ["blood", "urine", "radiology", "pathology", "cardiac", "liver", "kidney", "thyroid", "lipid", "diabetes", "other"];
export declare const ALLOWED_MIME_TYPES: readonly ["application/pdf", "image/jpeg", "image/png"];
export declare class GetUploadUrlDto {
    memberId: string;
    fileName: string;
    mimeType: string;
}
export declare class ConfirmUploadDto {
    testDate: string;
    labName: string;
    city: string;
    category: string;
    notes?: string;
}
