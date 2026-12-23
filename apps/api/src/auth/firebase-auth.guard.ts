import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Auth, DecodedIdToken } from 'firebase-admin/auth';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from '../common/metadata';
import type { AuthUser } from '../common/types/auth-user';
import { PrismaService } from '../prisma/prisma.service';
import { FIREBASE_ADMIN_AUTH } from './firebase-admin.constants';

function extractBearerToken(request: Request): string | null {
  const header = request.headers.authorization;
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) return null;
  return token;
}

@Injectable()
export class FirebaseAuthGuard implements CanActivate {
  constructor(
    @Inject(FIREBASE_ADMIN_AUTH) private readonly adminAuth: Auth | null,
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getClass(),
      context.getHandler(),
    ]);
    if (isPublic) return true;

    if (!this.adminAuth) {
      throw new UnauthorizedException('Authentication service is not configured');
    }

    const request = context.switchToHttp().getRequest<Request & { user?: unknown }>();
    const token = extractBearerToken(request);
    if (!token) throw new UnauthorizedException('Missing bearer token');

    let decoded: DecodedIdToken;
    try {
      decoded = await this.adminAuth.verifyIdToken(token, true);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/id-token-revoked') {
        throw new UnauthorizedException('Token revoked');
      }
      throw new UnauthorizedException('Invalid or expired token');
    }

    // Role and status always come from the database, never from the token or client.
    const user = await this.prisma.user.findUnique({ where: { firebaseUid: decoded.uid } });
    if (!user) throw new UnauthorizedException('User not registered');
    if (user.status !== 'active') {
      throw new ForbiddenException('Account is disabled or pending invitation');
    }

    const authUser: AuthUser = {
      id: user.id,
      firebaseUid: user.firebaseUid ?? decoded.uid,
      email: user.email,
      role: user.role,
    };
    request.user = authUser;
    return true;
  }
}
