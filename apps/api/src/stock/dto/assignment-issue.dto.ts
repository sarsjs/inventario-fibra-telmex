import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class AssignmentLineDto {
  @IsString() @MinLength(1) productId!: string;
  @Type(() => Number)
  @IsNumber({ allowInfinity: false, allowNaN: false })
  @Min(0.000001)
  quantity!: number;
  @IsOptional() @IsString() @MinLength(1) serialNumberId?: string;
}

export class AssignmentIssueDto {
  @IsString() @MinLength(1) installerId!: string;
  @IsString() @MinLength(1) warehouseId!: string;
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AssignmentLineDto)
  lines!: AssignmentLineDto[];
}
