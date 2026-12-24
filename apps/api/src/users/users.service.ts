import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import type { Role, User, UserStatus } from '../generated/prisma/client';
import { ADMIN_ADVISORY_LOCK_ID } from '../common/constants';
import type { AuthUser } from '../common/types/auth-user';
import { AuditService } from '../audit/audit.service';
import { InvitationsService } from '../invitations/invitations.service';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateUserDto } from './dto/create-user.dto';
import type { UpdateUserDto } from './dto/update-user.dto';

export interface UserProfile {
  id: string;
  firebaseUid: string | null;
  email: string;
  name: string;
  role: Role;
  status: UserStatus;
  lastLoginAt: Date | null;
  createdAt: Date;
}

function toProfile(user: User): UserProfile {
  return {
    id: user.id,
    firebaseUid: user.firebaseUid,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly invitations: InvitationsService,
  ) {}

  async findByFirebaseUid(firebaseUid: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { firebaseUid } });
  }

  async list(): Promise<UserProfile[]> {
    const users = await this.prisma.user.findMany({ orderBy: { createdAt: 'desc' } });
    return users.map(toProfile);
  }

  async findByIdOrThrow(id: string): Promise<UserProfile> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return toProfile(user);
  }

  /**
   * Creates an invited user (status=invited) without a Firebase account, plus a
   * single-use invitation whose plaintext token is returned exactly once.
   * Both rows are written in one transaction (atomic compensation on failure).
   */
  async create(
    dto: CreateUserDto,
    actor: AuthUser,
  ): Promise<{ user: UserProfile; invitationToken: string }> {
    const email = dto.email.toLowerCase().trim();

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException('A user with this email already exists');

    const invitationToken = this.invitations.generateToken();
    const tokenHash = this.invitations.hashToken(invitationToken);

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: { email, name: dto.name.trim(), role: dto.role, status: 'invited' },
      });
      await tx.invitation.create({
        data: {
          email,
          role: dto.role,
          tokenHash,
          createdById: actor.id,
          expiresAt: this.invitations.expiresAt(),
        },
      });
      return created;
    });

    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'users.create',
      targetType: 'user',
      targetId: user.id,
      detail: { email, role: user.role },
    });

    return { user: toProfile(user), invitationToken };
  }

  /**
   * Replaces every unused invitation for a pending user with a fresh one-time token.
   * The plaintext token is returned once and is never stored in the database.
   */
  async reissueInvitation(
    id: string,
    actor: AuthUser,
  ): Promise<{ user: UserProfile; invitationToken: string }> {
    const result = await this.prisma.$transaction(async (tx) => {
      // Serialize reissues for this user so concurrent clicks cannot leave two valid tokens.
      await tx.$queryRaw(Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${id})::bigint)`);

      const user = await tx.user.findUnique({ where: { id } });
      if (!user) throw new NotFoundException('User not found');
      if (user.status !== 'invited' || user.firebaseUid) {
        throw new ConflictException('Only pending users can receive a new invitation');
      }

      const invitationToken = this.invitations.generateToken();
      await tx.invitation.updateMany({
        where: { email: user.email, usedAt: null },
        data: { usedAt: new Date() },
      });
      await tx.invitation.create({
        data: {
          email: user.email,
          role: user.role,
          tokenHash: this.invitations.hashToken(invitationToken),
          createdById: actor.id,
          expiresAt: this.invitations.expiresAt(),
        },
      });

      return { user, invitationToken };
    });

    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'users.invitation.reissued',
      targetType: 'user',
      targetId: result.user.id,
      detail: { email: result.user.email, role: result.user.role },
    });

    return { user: toProfile(result.user), invitationToken: result.invitationToken };
  }

  /**
   * Updates name/role/status. Changing an administrator's role or status runs
   * a "keep at least one active administrator" check inside a serialized
   * critical section (PostgreSQL advisory lock + transaction), so concurrent
   * requests cannot remove the last administrator.
   */
  async update(id: string, dto: UpdateUserDto, actor: AuthUser): Promise<UserProfile> {
    const target = await this.prisma.user.findUnique({ where: { id } });
    if (!target) throw new NotFoundException('User not found');

    const isSelf = target.id === actor.id;
    const changesRole = dto.role !== undefined && dto.role !== target.role;
    const changesStatus = dto.status !== undefined && dto.status !== target.status;

    if (isSelf && (changesRole || changesStatus)) {
      throw new ConflictException('You cannot change your own role or status');
    }

    const removesAdmin =
      target.role === 'administrator' &&
      target.status === 'active' &&
      ((dto.role !== undefined && dto.role !== 'administrator') ||
        (dto.status !== undefined && dto.status !== 'active'));

    const mutatesState = changesRole || changesStatus;

    const updated = await this.prisma.$transaction(async (tx) => {
      if (mutatesState) {
        // Serialized critical section: serialize admin-state mutations.
        await tx.$queryRaw(
          Prisma.sql`SELECT pg_advisory_xact_lock(${Number(ADMIN_ADVISORY_LOCK_ID)}::bigint)`,
        );
        if (removesAdmin) {
          const activeAdmins = await tx.user.count({
            where: { role: 'administrator', status: 'active' },
          });
          if (activeAdmins <= 1) {
            throw new ConflictException('Cannot remove the last active administrator');
          }
        }
      }

      return tx.user.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.role !== undefined ? { role: dto.role } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
        },
      });
    });

    if (mutatesState) {
      await this.audit.record({
        actorId: actor.id,
        actorEmail: actor.email,
        action: 'users.update',
        targetType: 'user',
        targetId: id,
        detail: {
          before: { role: target.role, status: target.status },
          after: { role: updated.role, status: updated.status },
        },
      });
    }

    return toProfile(updated);
  }

  async setStatus(id: string, status: UserStatus, actor: AuthUser): Promise<UserProfile> {
    return this.update(id, { status }, actor);
  }
}
