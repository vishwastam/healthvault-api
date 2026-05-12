import {
  Injectable, BadRequestException, NotFoundException, ForbiddenException,
} from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { db, User } from '../common/store';
import { GetUploadUrlDto, ConfirmUploadDto } from './reports.dto';
import { S3Service } from './s3.service';
import { UsersService } from '../users/users.service';

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

@Injectable()
export class ReportsService {
  constructor(
    private s3: S3Service,
    private users: UsersService,
  ) {}

  async getUploadUrl(user: User, dto: GetUploadUrlDto) {
    this.users.assertMemberOwnership(user.userId, dto.memberId);

    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(dto.mimeType)) {
      throw new BadRequestException('Unsupported file type');
    }

    const reportId = uuidv4();
    const ext = dto.mimeType === 'application/pdf' ? 'pdf'
      : dto.mimeType === 'image/jpeg' ? 'jpg' : 'png';
    const s3Key = `${user.userId}/${dto.memberId}/${reportId}/${dto.fileName}`;

    const uploadUrl = await this.s3.getPresignedUploadUrl(s3Key, dto.mimeType);

    // Pre-create report row as pending
    db.reports.set(reportId, {
      reportId, memberId: dto.memberId, status: 'pending',
      s3Key, fileName: dto.fileName, mimeType: dto.mimeType,
      fileSizeBytes: 0, testDate: '', labName: '', city: '', category: '',
      uploadedAt: new Date(),
    });

    return { uploadUrl, reportId };
  }

  async confirmUpload(user: User, reportId: string, dto: ConfirmUploadDto) {
    const report = db.reports.get(reportId);
    if (!report || report.status === 'deleted') throw new NotFoundException('Report not found');

    // Ownership check via member
    this.users.assertMemberOwnership(user.userId, report.memberId);

    if (report.status !== 'pending') {
      throw new BadRequestException('Report already confirmed');
    }

    // Validate test date not in future
    if (new Date(dto.testDate) > new Date()) {
      throw new BadRequestException('Test date cannot be in the future');
    }

    // Verify S3 object exists
    const exists = await this.s3.objectExists(report.s3Key);
    if (!exists) throw new BadRequestException('Upload not found. Please re-upload the file.');

    Object.assign(report, {
      status: 'active',
      testDate: dto.testDate,
      labName: dto.labName.trim(),
      city: dto.city.trim(),
      category: dto.category,
      notes: dto.notes?.trim(),
    });

    return this.safeReport(report);
  }

  getReports(user: User, memberId: string, category?: string, page = 1, limit = 20) {
    this.users.assertMemberOwnership(user.userId, memberId);

    let reports = db.findReportsByMember(memberId);
    if (category) reports = reports.filter((r) => r.category === category);

    const total = reports.length;
    const paginated = reports.slice((page - 1) * limit, page * limit);

    return { reports: paginated.map(this.safeReport), total, page, limit };
  }

  getReport(user: User, reportId: string) {
    const report = db.reports.get(reportId);
    if (!report || report.status === 'deleted') throw new NotFoundException('Report not found');
    this.users.assertMemberOwnership(user.userId, report.memberId);

    return {
      ...this.safeReport(report),
      // In prod: generate real presigned GET URL. Stub returns a placeholder.
      signedUrl: `http://localhost:3000/stub-s3/${encodeURIComponent(report.s3Key)}`,
    };
  }

  deleteReport(user: User, reportId: string) {
    const report = db.reports.get(reportId);
    if (!report || report.status === 'deleted') throw new NotFoundException('Report not found');
    this.users.assertMemberOwnership(user.userId, report.memberId);
    report.status = 'deleted';
    report.deletedAt = new Date();
    return { success: true };
  }

  private safeReport(r: NonNullable<ReturnType<typeof db.reports.get>>) {
    const { s3Key, ...safe } = r; // never expose raw S3 key to client
    return safe;
  }
}
