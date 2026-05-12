export declare class SendOtpDto {
    mobile: string;
}
export declare class VerifyOtpDto {
    mobile: string;
    otp: string;
    requestId: string;
}
export declare class RefreshTokenDto {
    refreshToken: string;
}
