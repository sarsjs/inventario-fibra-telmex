import { IsString, MinLength, MaxLength } from 'class-validator';

export class AddSerialDto {
  @IsString() @MinLength(1) productId!: string;
  @IsString() @MinLength(1) warehouseId!: string;
  @IsString() @MinLength(1) @MaxLength(200) serial!: string;
}
