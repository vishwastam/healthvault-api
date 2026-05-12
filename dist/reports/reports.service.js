"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportsService = void 0;
const common_1 = require("@nestjs/common");
const uuid_1 = require("uuid");
const store_1 = require("../common/store");
const s3_service_1 = require("./s3.service");
const users_service_1 = require("../users/users.service");
const MAX_FILE_SIZE = 20 * 1024 * 1024;
let ReportsService = class ReportsService {
    s3;
    users;
    constructor(s3, users) {
        this.s3 = s3;
        this.users = users;
    }
    async getUploadUrl(user, dto) {
        this.users.assertMemberOwnership(user.userId, dto.memberId);
        if (!['application/pdf', 'image/jpeg', 'image/png'].includes(dto.mimeType)) {
            throw new common_1.BadRequestException('Unsupported file type');
        }
        const reportId = (0, uuid_1.v4)();
        const ext = dto.mimeType === 'application/pdf' ? 'pdf'
            : dto.mimeType === 'image/jpeg' ? 'jpg' : 'png';
        const s3Key = `${user.userId}/${dto.memberId}/${reportId}/${dto.fileName}`;
        const uploadUrl = await this.s3.getPresignedUploadUrl(s3Key, dto.mimeType);
        store_1.db.reports.set(reportId, {
            reportId, memberId: dto.memberId, status: 'pending',
            s3Key, fileName: dto.fileName, mimeType: dto.mimeType,
            fileSizeBytes: 0, testDate: '', labName: '', city: '', category: '',
            uploadedAt: new Date(),
        });
        return { uploadUrl, reportId };
    }
    async confirmUpload(user, reportId, dto) {
        const report = store_1.db.reports.get(reportId);
        if (!report || report.status === 'deleted')
            throw new common_1.NotFoundException('Report not found');
        this.users.assertMemberOwnership(user.userId, report.memberId);
        if (report.status !== 'pending') {
            throw new common_1.BadRequestException('Report already confirmed');
        }
        if (new Date(dto.testDate) > new Date()) {
            throw new common_1.BadRequestException('Test date cannot be in the future');
        }
        const exists = await this.s3.objectExists(report.s3Key);
        if (!exists)
            throw new common_1.BadRequestException('Upload not found. Please re-upload the file.');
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
    getReports(user, memberId, category, page = 1, limit = 20) {
        this.users.assertMemberOwnership(user.userId, memberId);
        let reports = store_1.db.findReportsByMember(memberId);
        if (category)
            reports = reports.filter((r) => r.category === category);
        const total = reports.length;
        const paginated = reports.slice((page - 1) * limit, page * limit);
        return { reports: paginated.map(this.safeReport), total, page, limit };
    }
    getReport(user, reportId) {
        const report = store_1.db.reports.get(reportId);
        if (!report || report.status === 'deleted')
            throw new common_1.NotFoundException('Report not found');
        this.users.assertMemberOwnership(user.userId, report.memberId);
        return {
            ...this.safeReport(report),
            signedUrl: `http://localhost:3000/stub-s3/${encodeURIComponent(report.s3Key)}`,
        };
    }
    deleteReport(user, reportId) {
        const report = store_1.db.reports.get(reportId);
        if (!report || report.status === 'deleted')
            throw new common_1.NotFoundException('Report not found');
        this.users.assertMemberOwnership(user.userId, report.memberId);
        report.status = 'deleted';
        report.deletedAt = new Date();
        return { success: true };
    }
    safeReport(r) {
        const { s3Key, ...safe } = r;
        return safe;
    }
};
exports.ReportsService = ReportsService;
exports.ReportsService = ReportsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [s3_service_1.S3Service,
        users_service_1.UsersService])
], ReportsService);
//# sourceMappingURL=reports.service.js.map