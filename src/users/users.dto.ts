import { IsString, IsOptional, Length, IsDateString, IsIn } from 'class-validator';

export class CreateProfileDto {
  @IsString()
  @Length(2, 50)
  name: string;

  @IsOptional()
  @IsDateString()
  dob?: string;

  @IsOptional()
  @IsIn(['male', 'female', 'other', 'prefer_not_to_say'])
  gender?: string;
}

export class AddFamilyMemberDto {
  @IsString()
  @Length(2, 50)
  name: string;

  @IsOptional()
  @IsDateString()
  dob?: string;

  @IsOptional()
  @IsIn(['male', 'female', 'other', 'prefer_not_to_say'])
  gender?: string;

  @IsOptional()
  @IsIn(['self', 'spouse', 'parent', 'child', 'sibling', 'other'])
  relation?: string;
}
