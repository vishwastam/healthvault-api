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
exports.ConfirmUploadDto = exports.GetUploadUrlDto = exports.ALLOWED_MIME_TYPES = exports.REPORT_CATEGORIES = void 0;
const class_validator_1 = require("class-validator");
exports.REPORT_CATEGORIES = [
    'blood', 'urine', 'radiology', 'pathology',
    'cardiac', 'liver', 'kidney', 'thyroid', 'lipid', 'diabetes', 'other',
];
exports.ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
class GetUploadUrlDto {
    memberId;
    fileName;
    mimeType;
}
exports.GetUploadUrlDto = GetUploadUrlDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], GetUploadUrlDto.prototype, "memberId", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(1, 200),
    __metadata("design:type", String)
], GetUploadUrlDto.prototype, "fileName", void 0);
__decorate([
    (0, class_validator_1.IsIn)(exports.ALLOWED_MIME_TYPES),
    __metadata("design:type", String)
], GetUploadUrlDto.prototype, "mimeType", void 0);
class ConfirmUploadDto {
    testDate;
    labName;
    city;
    category;
    notes;
}
exports.ConfirmUploadDto = ConfirmUploadDto;
__decorate([
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], ConfirmUploadDto.prototype, "testDate", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 100),
    __metadata("design:type", String)
], ConfirmUploadDto.prototype, "labName", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 60),
    __metadata("design:type", String)
], ConfirmUploadDto.prototype, "city", void 0);
__decorate([
    (0, class_validator_1.IsIn)(exports.REPORT_CATEGORIES),
    __metadata("design:type", String)
], ConfirmUploadDto.prototype, "category", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], ConfirmUploadDto.prototype, "notes", void 0);
//# sourceMappingURL=reports.dto.js.map