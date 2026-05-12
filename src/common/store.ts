/**
 * In-memory data store for development.
 * Replace with TypeORM + PostgreSQL before production.
 */

import { v4 as uuidv4 } from 'uuid';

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

class Store {
  users: Map<string, User> = new Map();
  otpRequests: Map<string, OtpRequest> = new Map();
  familyMembers: Map<string, FamilyMember> = new Map();
  refreshTokens: Map<string, RefreshToken> = new Map();
  reports: Map<string, Report> = new Map();

  // Helpers
  findUserByMobile(mobile: string) {
    return [...this.users.values()].find((u) => u.mobile === mobile);
  }

  findMembersByUser(userId: string) {
    return [...this.familyMembers.values()].filter((m) => m.userId === userId);
  }

  findReportsByMember(memberId: string) {
    return [...this.reports.values()]
      .filter((r) => r.memberId === memberId && r.status !== 'deleted')
      .sort((a, b) => new Date(b.testDate).getTime() - new Date(a.testDate).getTime());
  }
}

export const db = new Store();
