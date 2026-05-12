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
exports.S3Service = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
let S3Service = class S3Service {
    config;
    useStub;
    constructor(config) {
        this.config = config;
        this.useStub = config.get('USE_STUB_S3') === 'true';
    }
    async getPresignedUploadUrl(key, mimeType) {
        if (this.useStub) {
            console.log(`[STUB S3] Presigned URL for key=${key}`);
            return `http://localhost:3000/stub-s3/${encodeURIComponent(key)}`;
        }
        throw new Error('AWS S3 not configured. Set USE_STUB_S3=true for dev.');
    }
    async objectExists(key) {
        if (this.useStub) {
            console.log(`[STUB S3] HEAD check for key=${key} → true`);
            return true;
        }
        return false;
    }
};
exports.S3Service = S3Service;
exports.S3Service = S3Service = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], S3Service);
//# sourceMappingURL=s3.service.js.map