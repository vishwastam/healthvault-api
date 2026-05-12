import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
export declare class AuthService {
    private jwt;
    private config;
    private otpRateLimit;
    private lockouts;
    constructor(jwt: JwtService, config: ConfigService);
    sendOtp(mobile: string): Promise<{
        requestId: string;
        expiresIn: number;
    }>;
    verifyOtp(mobile: string, otp: string, requestId: string): Promise<{
        isNewUser: boolean;
        accessToken: string;
        refreshToken: string;
    }>;
    refreshTokens(rawToken: string): Promise<{
        accessToken: string;
        refreshToken: string;
    }>;
    issueTokens(userId: string): Promise<{
        accessToken: string;
        refreshToken: string;
    }>;
    private generateOtp;
    private checkRateLimit;
    private checkLockout;
    private callMsg91;
}
