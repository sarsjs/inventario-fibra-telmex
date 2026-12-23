import { Body, Controller, Get, Ip, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import type { AuthUser } from '../common/types/auth-user';
import { AuthService } from './auth.service';
import { LinkAccountDto } from './dto/link-account.dto';

@Controller('v1/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** Public: invited users have no firebaseUid yet, so the global guard is skipped. */
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('link')
  link(@Body() dto: LinkAccountDto, @Ip() ip: string) {
    return this.authService.linkAccount(dto.idToken, dto.invitationToken, ip);
  }

  /** Explicit session signal — the client calls this once per sign-in/refresh. */
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Post('session')
  async session(@CurrentUser() user: AuthUser) {
    await this.authService.session(user);
    return { ok: true };
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
