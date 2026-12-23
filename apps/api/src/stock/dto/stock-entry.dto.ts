import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, Min, MinLength, MaxLength } from 'class-validator';

export class StockEntryDto {
  @IsString() @MinLength(1) productId!: string;
  @IsString() @MinLength(1) warehouseId!: string;
  @Type(() => Number)
  @IsNumber({ allowInfinity: false, allowNaN: false })
  @Min(0.000001)
  quantity!: number;
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
}
