import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Auth, DecodedIdToken } from 'firebase-admin/auth';
import { AuditService } from '../audit/audit.service';
import type { AuthUser } from '../common/types/auth-user';
import type { Role } from '../generated/prisma/client';
import { InvitationsService } from '../invitations/invitations.service';
import { PrismaService } from '../prisma/prisma.service';
import { FIREBASE_ADMIN_AUTH } from './firebase-admin.constants';

const SESSION_TOUCH_INTERVAL_MS = 60 * 60 * 1000; // 1 hour

export interface SafeUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(FIREBASE_ADMIN_AUTH) private readonly adminAuth: Auth | null,
    private readonly prisma: PrismaService,
    private readonly invitations: InvitationsService,
    private readonly audit: AuditService,
  ) {}

  private requireAuth(): Auth {
    if (!this.adminAuth) {
      throw new ServiceUnavailableException('Authentication service is not configured');
    }
    return this.adminAuth;
  }

  /**
   * Links a verified Firebase account to an invited user. This route is @Public
   * (the global guard would block invited users with no firebaseUid yet), so we
   * verify everything explicitly here and trust nothing from the client except
   * the bearer ID token, which Firebase cryptographically signs.
   */
  async linkAccount(idToken: string, invitationToken: string, ip?: string): Promise<SafeUser> {
    const auth = this.requireAuth();

    let decoded: DecodedIdToken;
    try {
      decoded = await auth.verifyIdToken(idToken, true);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      throw new UnauthorizedException(
        code === 'auth/id-token-revoked' ? 'Token revoked' : 'Invalid or expired token',
      );
    }

    if (decoded.email_verified !== true) {
      throw new ForbiddenException('Email address is not verified');
    }
    const tokenEmail = decoded.email?.toLowerCase();
    if (!tokenEmail) {
      throw new ForbiddenException('Email address is required');
    }

    // Validate the invitation by hash, expiry and exact email match. Never
    // auto-link by email coincidence alone: the invitation is the credential.
    const tokenHash = this.invitations.hashToken(invitationToken);
    const invitation = await this.prisma.invitation.findUnique({ where: { tokenHash } });
    if (!invitation) throw new ForbiddenException('Invalid invitation');
    if (invitation.usedAt) throw new ForbiddenException('Invitation has already been used');
    if (invitation.expiresAt.getTime() < Date.now())
      throw new ForbiddenException('Invitation has expired');
    if (invitation.email.toLowerCase() !== tokenEmail) {
      throw new ForbiddenException('Invitation does not match this email address');
    }

    // Prevent account takeover: a Firebase account must not already be linked.
    const existingByUid = await this.prisma.user.findUnique({
      where: { firebaseUid: decoded.uid },
    });
    if (existingByUid) {
      throw new ConflictException('This Firebase account is already linked to another user');
    }

    const linked = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { email: tokenEmail } });
      if (!user) throw new ForbiddenException('No user registered for this email address');
      if (user.firebaseUid && user.firebaseUid !== decoded.uid) {
        throw new ConflictException('User is already linked to a different account');
      }
      await tx.invitation.update({ where: { id: invitation.id }, data: { usedAt: new Date() } });
      return tx.user.update({
        where: { id: user.id },
        data: { firebaseUid: decoded.uid, status: 'active', lastLoginAt: new Date() },
      });
    });

    await this.audit.record({
      actorId: linked.id,
      actorEmail: linked.email,
      action: 'users.link',
      targetType: 'user',
      targetId: linked.id,
      ip,
    });

    return { id: linked.id, email: linked.email, name: linked.name, role: linked.role };
  }

  /**
   * Updates lastLoginAt on an explicit session signal (the client fires this
   * once per sign-in/refresh), throttled so rapid repeats do not write every
   * time. It is NOT called on ordinary API requests.
   */
  async session(user: AuthUser): Promise<void> {
    const existing = await this.prisma.user.findUnique({ where: { id: user.id } });
    if (!existing) return;

    const last = existing.lastLoginAt;
    if (last && Date.now() - last.getTime() < SESSION_TOUCH_INTERVAL_MS) {
      return;
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });
  }
}
