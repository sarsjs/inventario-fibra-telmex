import { Body, Controller, Get, Inject, Logger, Param, Patch, Post } from '@nestjs/common';
import type { Auth } from 'firebase-admin/auth';
import { FIREBASE_ADMIN_AUTH } from '../auth/firebase-admin.constants';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import type { AuthUser } from '../common/types/auth-user';
import { Role } from '../generated/prisma/client';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@Controller('v1/users')
@Roles(Role.administrator)
export class UsersController {
  private readonly logger = new Logger(UsersController.name);

  constructor(
    private readonly usersService: UsersService,
    @Inject(FIREBASE_ADMIN_AUTH) private readonly adminAuth: Auth | null,
  ) {}

  @Get()
  list() {
    return this.usersService.list();
  }

  @Post()
  create(@Body() dto: CreateUserDto, @CurrentUser() actor: AuthUser) {
    return this.usersService.create(dto, actor);
  }

  @Post(':id/invitation')
  reissueInvitation(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.usersService.reissueInvitation(id, actor);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.usersService.findByIdOrThrow(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateUserDto, @CurrentUser() actor: AuthUser) {
    return this.usersService.update(id, dto, actor);
  }

  @Post(':id/activate')
  activate(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.usersService.setStatus(id, 'active', actor);
  }

  @Post(':id/deactivate')
  async deactivate(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    const updated = await this.usersService.setStatus(id, 'disabled', actor);
    // Revoke Firebase refresh tokens so a disabled account cannot keep renewing.
    // Best-effort: the database status is the source of truth for the guard.
    if (this.adminAuth && updated.firebaseUid) {
      try {
        await this.adminAuth.revokeRefreshTokens(updated.firebaseUid);
      } catch (error) {
        this.logger.warn(`Failed to revoke refresh tokens for ${id}: ${(error as Error).message}`);
      }
    }
    return updated;
  }
}
