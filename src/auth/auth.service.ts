import {
  Injectable, BadRequestException, UnauthorizedException, ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../common/store';

@Injectable()
export class AuthService {
  // Rate limit tracker: mobile -> { count, windowStart }
  private otpRateLimit = new Map<string, { count: number; windowStart: number }>();
  // Lockout tracker: mobile -> lockedUntil
  private lockouts = new Map<string, number>();

  constructor(
    private jwt: JwtService,
    private config: ConfigService,
  ) {}

  // ── OTP Send ────────────────────────────────────────────────────────────────

  async sendOtp(mobile: string) {
    this.checkRateLimit(mobile);

    const otp = this.config.get('USE_STUB_OTP') === 'true'
      ? this.config.get('STUB_OTP')   // Always 123456 in dev
      : this.generateOtp();

    // In production: call MSG91 here
    if (this.config.get('USE_STUB_OTP') !== 'true') {
      await this.callMsg91(mobile, otp);
    } else {
      console.log(`[STUB OTP] mobile=${mobile} otp=${otp}`);
    }

    const otpHash = await bcrypt.hash(otp, 10);
    const requestId = uuidv4();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 min

    // Remove any existing pending OTP for this mobile
    for (const [key, req] of db.otpRequests.entries()) {
      if (req.mobile === mobile) db.otpRequests.delete(key);
    }

    db.otpRequests.set(requestId, {
      requestId, mobile, otpHash, expiresAt, attempts: 0, createdAt: new Date(),
    });

    return { requestId, expiresIn: 300 };
  }

  // ── OTP Verify ──────────────────────────────────────────────────────────────

  async verifyOtp(mobile: string, otp: string, requestId: string) {
    this.checkLockout(mobile);

    const request = db.otpRequests.get(requestId);
    if (!request || request.mobile !== mobile) {
      throw new BadRequestException('Invalid OTP request');
    }
    if (new Date() > request.expiresAt) {
      db.otpRequests.delete(requestId);
      throw new BadRequestException('OTP expired');
    }

    const valid = await bcrypt.compare(otp, request.otpHash);
    if (!valid) {
      request.attempts += 1;
      if (request.attempts >= 3) {
        this.lockouts.set(mobile, Date.now() + 10 * 60 * 1000);
        db.otpRequests.delete(requestId);
        throw new ForbiddenException('Too many attempts. Try again in 10 minutes.');
      }
      throw new UnauthorizedException(`Incorrect OTP. ${3 - request.attempts} attempts remaining.`);
    }

    db.otpRequests.delete(requestId);

    // Upsert user
    let user = db.findUserByMobile(mobile);
    const isNewUser = !user;
    if (!user) {
      const userId = uuidv4();
      user = { userId, mobile, createdAt: new Date(), lastLoginAt: new Date() };
      db.users.set(userId, user);
    } else {
      user.lastLoginAt = new Date();
    }

    const tokens = await this.issueTokens(user.userId);
    return { ...tokens, isNewUser };
  }

  // ── Token Refresh ───────────────────────────────────────────────────────────

  async refreshTokens(rawToken: string) {
    const stored = [...db.refreshTokens.values()].find(
      (t) => !t.revokedAt && bcrypt.compareSync(rawToken, t.tokenHash),
    );
    if (!stored || new Date() > stored.expiresAt) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    // Rotate
    stored.revokedAt = new Date();
    return this.issueTokens(stored.userId);
  }

  // ── Helpers ─────────────────────────────────────────────────────────────────

  async issueTokens(userId: string) {
    const accessToken = this.jwt.sign({ sub: userId }, { expiresIn: '15m' });
    const rawRefresh = uuidv4();
    const tokenHash = await bcrypt.hash(rawRefresh, 10);
    const tokenId = uuidv4();
    db.refreshTokens.set(tokenId, {
      tokenId, userId, tokenHash,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });
    return { accessToken, refreshToken: rawRefresh };
  }

  private generateOtp() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  private checkRateLimit(mobile: string) {
    const now = Date.now();
    const entry = this.otpRateLimit.get(mobile);
    if (!entry || now - entry.windowStart > 10 * 60 * 1000) {
      this.otpRateLimit.set(mobile, { count: 1, windowStart: now });
      return;
    }
    if (entry.count >= 3) {
      throw new ForbiddenException('Too many OTP requests. Try again in 10 minutes.');
    }
    entry.count += 1;
  }

  private checkLockout(mobile: string) {
    const until = this.lockouts.get(mobile);
    if (until && Date.now() < until) {
      const remaining = Math.ceil((until - Date.now()) / 60000);
      throw new ForbiddenException(`Account locked. Try again in ${remaining} minute(s).`);
    }
  }

  private async callMsg91(mobile: string, otp: string) {
    // TODO: replace stub with real MSG91 call
    // const authKey = this.config.get('MSG91_AUTH_KEY');
    // const templateId = this.config.get('MSG91_TEMPLATE_ID');
    // await axios.post('https://api.msg91.com/api/v5/otp', { ...})
    throw new Error('MSG91 not configured. Set USE_STUB_OTP=true for dev.');
  }
}
