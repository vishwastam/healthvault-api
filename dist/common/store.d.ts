export interface User {
    userId: string;
    mobile: string;
    createdAt: Date;
    lastLoginAt: Date;
}
export interface OtpRequest {
    requestId: string;
    mobile: string;
    otpHash: string;
    expiresAt: Date;
    attempts: number;
    createdAt: Date;
}
export interface FamilyMember {
    memberId: string;
    userId: string;
    name: string;
    dob?: string;
    gender?: string;
    isPrimary: boolean;
    createdAt: Date;
}
export interface RefreshToken {
    tokenId: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    revokedAt?: Date;
}
export interface Report {
    reportId: string;
    memberId: string;
    status: 'pending' | 'active' | 'deleted';
    s3Key: string;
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
}
declare class Store {
    users: Map<string, User>;
    otpRequests: Map<string, OtpRequest>;
    familyMembers: Map<string, FamilyMember>;
    refreshTokens: Map<string, RefreshToken>;
    reports: Map<string, Report>;
    findUserByMobile(mobile: string): User | undefined;
    findMembersByUser(userId: string): FamilyMember[];
    findReportsByMember(memberId: string): Report[];
}
export declare const db: Store;
export {};
