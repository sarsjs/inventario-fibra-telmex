import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';

export class EvidenceImageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(14_000_000)
  evidenceBase64!: string;

  @IsIn(['image/jpeg', 'image/png', 'image/webp'])
  evidenceMimeType!: 'image/jpeg' | 'image/png' | 'image/webp';
}
