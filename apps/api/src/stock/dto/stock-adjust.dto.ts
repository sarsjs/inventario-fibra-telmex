import { Type } from 'class-transformer';
import { IsNumber, IsString, Min, MinLength, MaxLength } from 'class-validator';

export class StockAdjustDto {
  @IsString() @MinLength(1) productId!: string;
  @IsString() @MinLength(1) warehouseId!: string;
  @Type(() => Number)
  @IsNumber({ allowInfinity: false, allowNaN: false })
  @Min(0)
  countedQuantity!: number;
  @IsString() @MinLength(1) @MaxLength(500) notes!: string;
}
