import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class LinkAccountDto {
  /** Firebase ID token obtained by the client after a successful sign-in. */
  @IsString()
  @MinLength(20)
  @MaxLength(8192)
  idToken!: string;

  /** Optional compatibility path for older invitations. */
  @IsString()
  @MinLength(32)
  @MaxLength(128)
  @IsOptional()
  invitationToken?: string;
}
