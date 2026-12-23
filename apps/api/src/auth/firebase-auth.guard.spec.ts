import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Auth, DecodedIdToken } from 'firebase-admin/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service';
import { FirebaseAuthGuard } from './firebase-auth.guard';

function token(overrides: Record<string, unknown> = {}): DecodedIdToken {
  return {
    aud: 'inventory-project',
    auth_time: 1,
    exp: 4_000_000_000,
    iat: 1,
    iss: 'https://securetoken.google.com/inventory-project',
    sub: 'uid1',
    uid: 'uid1',
    firebase: { identities: {}, sign_in_provider: 'password' },
    ...overrides,
  } as DecodedIdToken;
}

function makeAdminAuth() {
  return { verifyIdToken: vi.fn() } as unknown as Auth;
}

function makePrisma() {
  return { user: { findUnique: vi.fn() } } as unknown as PrismaService;
}

function makeReflector(isPublic: boolean) {
  return { getAllAndOverride: vi.fn(() => isPublic) } as unknown as Reflector;
}

function makeContext(headers: Record<string, string>) {
  const request: { headers: Record<string, string>; user?: unknown } = { headers };
  const ctx = {
    getClass: () => ({}),
    getHandler: () => ({}),
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { ctx, request };
}

const ACTIVE_USER = {
  id: '1',
  firebaseUid: 'uid1',
  email: 'tecnico@tel.com',
  role: 'installer',
  status: 'active',
};

describe('FirebaseAuthGuard', () => {
  let adminAuth: ReturnType<typeof makeAdminAuth>;

  beforeEach(() => {
    adminAuth = makeAdminAuth();
  });

  it('grants access for a valid token and an active user (login correcta)', async () => {
    const prisma = makePrisma();
    vi.mocked(prisma.user.findUnique).mockResolvedValue(ACTIVE_USER as never);
    vi.mocked(adminAuth.verifyIdToken).mockResolvedValue(
      token({ uid: 'uid1', email: 'tecnico@tel.com' }),
    );

    const guard = new FirebaseAuthGuard(adminAuth, makeReflector(false), prisma);
    const { ctx, request } = makeContext({ authorization: 'Bearer token' });

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect((request.user as { role: string }).role).toBe('installer');
  });

  it('rejects an invalid or expired token (login incorrecta / token inválido)', async () => {
    const prisma = makePrisma();
    vi.mocked(adminAuth.verifyIdToken).mockRejectedValue(new Error('invalid token'));

    const guard = new FirebaseAuthGuard(adminAuth, makeReflector(false), prisma);
    const { ctx } = makeContext({ authorization: 'Bearer token' });

    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects a revoked token', async () => {
    const prisma = makePrisma();
    const err = new Error('revoked') as Error & { code: string };
    err.code = 'auth/id-token-revoked';
    vi.mocked(adminAuth.verifyIdToken).mockRejectedValue(err);

    const guard = new FirebaseAuthGuard(adminAuth, makeReflector(false), prisma);
    const { ctx } = makeContext({ authorization: 'Bearer token' });

    await expect(guard.canActivate(ctx)).rejects.toThrow('Token revoked');
  });

  it('rejects when the user is not registered', async () => {
    const prisma = makePrisma();
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null);
    vi.mocked(adminAuth.verifyIdToken).mockResolvedValue(token({ uid: 'uid1' }));

    const guard = new FirebaseAuthGuard(adminAuth, makeReflector(false), prisma);
    const { ctx } = makeContext({ authorization: 'Bearer token' });

    await expect(guard.canActivate(ctx)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects a disabled user (usuario desactivado)', async () => {
    const prisma = makePrisma();
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      ...ACTIVE_USER,
      status: 'disabled',
    } as never);
    vi.mocked(adminAuth.verifyIdToken).mockResolvedValue(token({ uid: 'uid1' }));

    const guard = new FirebaseAuthGuard(adminAuth, makeReflector(false), prisma);
    const { ctx } = makeContext({ authorization: 'Bearer token' });

    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });

  it('rejects an invited (not yet linked) user', async () => {
    const prisma = makePrisma();
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      ...ACTIVE_USER,
      status: 'invited',
    } as never);
    vi.mocked(adminAuth.verifyIdToken).mockResolvedValue(token({ uid: 'uid1' }));

    const guard = new FirebaseAuthGuard(adminAuth, makeReflector(false), prisma);
    const { ctx } = makeContext({ authorization: 'Bearer token' });

    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });

  it('skips verification on public routes', async () => {
    const prisma = makePrisma();
    const guard = new FirebaseAuthGuard(adminAuth, makeReflector(true), prisma);
    const { ctx } = makeContext({});

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(adminAuth.verifyIdToken).not.toHaveBeenCalled();
  });
});
