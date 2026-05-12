import { IsString, Matches, Length, IsNumberString } from 'class-validator';

export class SendOtpDto {
  @IsNumberString()
  @Length(10, 10, { message: 'Mobile must be exactly 10 digits' })
  mobile: string;
}

export class VerifyOtpDto {
  @IsNumberString()
  @Length(10, 10)
  mobile: string;

  @IsString()
  @Length(6, 6, { message: 'OTP must be 6 digits' })
  otp: string;

  @IsString()
  requestId: string;
}

export class RefreshTokenDto {
  @IsString()
  refreshToken: string;
}
