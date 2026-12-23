import { IsString, MaxLength, MinLength } from 'class-validator';

export class LinkAccountDto {
  /** Firebase ID token obtained by the client after a successful sign-in. */
  @IsString()
  @MinLength(20)
  @MaxLength(8192)
  idToken!: string;

  /** One-time invitation token shared out-of-band by the administrator. */
  @IsString()
  @MinLength(32)
  @MaxLength(128)
  invitationToken!: string;
}
