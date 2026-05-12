"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const bcrypt = __importStar(require("bcrypt"));
const uuid_1 = require("uuid");
const store_1 = require("../common/store");
let AuthService = class AuthService {
    jwt;
    config;
    otpRateLimit = new Map();
    lockouts = new Map();
    constructor(jwt, config) {
        this.jwt = jwt;
        this.config = config;
    }
    async sendOtp(mobile) {
        this.checkRateLimit(mobile);
        const otp = this.config.get('USE_STUB_OTP') === 'true'
            ? this.config.get('STUB_OTP')
            : this.generateOtp();
        if (this.config.get('USE_STUB_OTP') !== 'true') {
            await this.callMsg91(mobile, otp);
        }
        else {
            console.log(`[STUB OTP] mobile=${mobile} otp=${otp}`);
        }
        const otpHash = await bcrypt.hash(otp, 10);
        const requestId = (0, uuid_1.v4)();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
        for (const [key, req] of store_1.db.otpRequests.entries()) {
            if (req.mobile === mobile)
                store_1.db.otpRequests.delete(key);
        }
        store_1.db.otpRequests.set(requestId, {
            requestId, mobile, otpHash, expiresAt, attempts: 0, createdAt: new Date(),
        });
        return { requestId, expiresIn: 300 };
    }
    async verifyOtp(mobile, otp, requestId) {
        this.checkLockout(mobile);
        const request = store_1.db.otpRequests.get(requestId);
        if (!request || request.mobile !== mobile) {
            throw new common_1.BadRequestException('Invalid OTP request');
        }
        if (new Date() > request.expiresAt) {
            store_1.db.otpRequests.delete(requestId);
            throw new common_1.BadRequestException('OTP expired');
        }
        const valid = await bcrypt.compare(otp, request.otpHash);
        if (!valid) {
            request.attempts += 1;
            if (request.attempts >= 3) {
                this.lockouts.set(mobile, Date.now() + 10 * 60 * 1000);
                store_1.db.otpRequests.delete(requestId);
                throw new common_1.ForbiddenException('Too many attempts. Try again in 10 minutes.');
            }
            throw new common_1.UnauthorizedException(`Incorrect OTP. ${3 - request.attempts} attempts remaining.`);
        }
        store_1.db.otpRequests.delete(requestId);
        let user = store_1.db.findUserByMobile(mobile);
        const isNewUser = !user;
        if (!user) {
            const userId = (0, uuid_1.v4)();
            user = { userId, mobile, createdAt: new Date(), lastLoginAt: new Date() };
            store_1.db.users.set(userId, user);
        }
        else {
            user.lastLoginAt = new Date();
        }
        const tokens = await this.issueTokens(user.userId);
        return { ...tokens, isNewUser };
    }
    async refreshTokens(rawToken) {
        const stored = [...store_1.db.refreshTokens.values()].find((t) => !t.revokedAt && bcrypt.compareSync(rawToken, t.tokenHash));
        if (!stored || new Date() > stored.expiresAt) {
            throw new common_1.UnauthorizedException('Invalid or expired refresh token');
        }
        stored.revokedAt = new Date();
        return this.issueTokens(stored.userId);
    }
    async issueTokens(userId) {
        const accessToken = this.jwt.sign({ sub: userId }, { expiresIn: '15m' });
        const rawRefresh = (0, uuid_1.v4)();
        const tokenHash = await bcrypt.hash(rawRefresh, 10);
        const tokenId = (0, uuid_1.v4)();
        store_1.db.refreshTokens.set(tokenId, {
            tokenId, userId, tokenHash,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        });
        return { accessToken, refreshToken: rawRefresh };
    }
    generateOtp() {
        return String(Math.floor(100000 + Math.random() * 900000));
    }
    checkRateLimit(mobile) {
        const now = Date.now();
        const entry = this.otpRateLimit.get(mobile);
        if (!entry || now - entry.windowStart > 10 * 60 * 1000) {
            this.otpRateLimit.set(mobile, { count: 1, windowStart: now });
            return;
        }
        if (entry.count >= 3) {
            throw new common_1.ForbiddenException('Too many OTP requests. Try again in 10 minutes.');
        }
        entry.count += 1;
    }
    checkLockout(mobile) {
        const until = this.lockouts.get(mobile);
        if (until && Date.now() < until) {
            const remaining = Math.ceil((until - Date.now()) / 60000);
            throw new common_1.ForbiddenException(`Account locked. Try again in ${remaining} minute(s).`);
        }
    }
    async callMsg91(mobile, otp) {
        throw new Error('MSG91 not configured. Set USE_STUB_OTP=true for dev.');
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [jwt_1.JwtService,
        config_1.ConfigService])
], AuthService);
//# sourceMappingURL=auth.service.js.map