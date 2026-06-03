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
  extractionStatus?: 'not_started' | 'processing' | 'completed' | 'failed';
  extractionError?: string;
}

export interface MarkerReading {
  recordId: string;
  reportId: string;
  memberId: string;
  userId: string;
  markerKey: string;
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  flag: 'HIGH' | 'NORMAL' | 'LOW';
  confidence: number;       // 0.0–1.0, from LLM extraction
  needsReview: boolean;     // true if confidence < 0.85
  testDate: string;
  extractedAt: Date;
  confirmedAt: Date | null;
}

export interface HealthSignal {
  signalId: string;
  userId: string;
  memberId: string;
  flagKey: string;
  // WATCH/TREND/ALERT: escalating risk tiers. IMPROVING: positive trend (Flag 6 vitamin D recovery only).
  severity: 'WATCH' | 'TREND' | 'ALERT' | 'IMPROVING';
  markers: string[];
  latestValues: Record<string, number>;
  triggerReadings: Array<{ date: string; markerKey: string; value: number; unit: string }>;
  consumerSummary: string;
  consumerAction: string;
  computedAt: Date;
  acknowledgedAt: Date | null;
  suppressed: boolean;
}

class Store {
  users: Map<string, User> = new Map();
  otpRequests: Map<string, OtpRequest> = new Map();
  familyMembers: Map<string, FamilyMember> = new Map();
  refreshTokens: Map<string, RefreshToken> = new Map();
  reports: Map<string, Report> = new Map();
  markerReadings: Map<string, MarkerReading> = new Map();
  healthSignals: Map<string, HealthSignal> = new Map();

  findReadingsByMember(memberId: string): MarkerReading[] {
    return [...this.markerReadings.values()]
      .filter(r => r.memberId === memberId)
      .sort((a, b) => a.testDate.localeCompare(b.testDate));
  }

  findReadingsByMemberAndMarker(memberId: string, markerKey: string): MarkerReading[] {
    return this.findReadingsByMember(memberId).filter(r => r.markerKey === markerKey);
  }

  findSignalsByMember(memberId: string): HealthSignal[] {
    return [...this.healthSignals.values()].filter(s => s.memberId === memberId);
  }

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

  findMarkersByReport(reportId: string): MarkerReading[] {
    return [...this.markerReadings.values()]
      .filter(r => r.reportId === reportId)
      .sort((a, b) => a.markerKey.localeCompare(b.markerKey));
  }

  findMarkersByMemberAndKey(memberId: string, markerKey: string): MarkerReading[] {
    return [...this.markerReadings.values()]
      .filter(r => r.memberId === memberId && r.markerKey === markerKey)
      .sort((a, b) => a.testDate.localeCompare(b.testDate));
  }
}

export const db = new Store();
