import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class ApproveReturnDto {
  @IsIn(['good', 'damaged', 'incomplete']) condition!: 'good' | 'damaged' | 'incomplete';
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
}

export class RejectReturnDto {
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
}
