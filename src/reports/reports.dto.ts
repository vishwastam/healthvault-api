import { IsString, IsOptional, Length, IsDateString, IsIn, IsUUID, MaxLength } from 'class-validator';

export const REPORT_CATEGORIES = [
  'blood', 'urine', 'radiology', 'pathology',
  'cardiac', 'liver', 'kidney', 'thyroid', 'lipid', 'diabetes', 'other',
] as const;

export const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'] as const;

export class GetUploadUrlDto {
  @IsUUID()
  memberId: string;

  @IsString()
  @Length(1, 200)
  fileName: string;

  @IsIn(ALLOWED_MIME_TYPES)
  mimeType: string;
}

export class ConfirmUploadDto {
  @IsDateString()
  testDate: string;

  @IsString()
  @Length(2, 100)
  labName: string;

  @IsString()
  @Length(2, 60)
  city: string;

  @IsIn(REPORT_CATEGORIES)
  category: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
