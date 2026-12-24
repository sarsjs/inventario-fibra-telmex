import { ConflictException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { Auth, DecodedIdToken } from 'firebase-admin/auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuditService } from '../audit/audit.service';
import { InvitationsService } from '../invitations/invitations.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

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

function makeAuth() {
  return { verifyIdToken: vi.fn() } as unknown as Auth;
}

function makePrisma() {
  const tx = {
    user: { findUnique: vi.fn(), update: vi.fn() },
    invitation: { findFirst: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    $queryRaw: vi.fn(),
  };
  const prisma = {
    user: { findUnique: vi.fn() },
    invitation: { findUnique: vi.fn() },
    auditLog: { create: vi.fn() },
    $transaction: vi.fn(async (fn: (t: unknown) => Promise<unknown>) => fn(tx)),
  };
  return { prisma: prisma as unknown as PrismaService, tx };
}

const VALID_ID_TOKEN = token({ uid: 'uid1', email: 'tecnico@tel.com', email_verified: true });

describe('AuthService.linkAccount', () => {
  let auth: ReturnType<typeof makeAuth>;
  let prisma: ReturnType<typeof makePrisma>['prisma'];
  let tx: ReturnType<typeof makePrisma>['tx'];
  let invitations: InvitationsService;
  let audit: AuditService;

  beforeEach(() => {
    auth = makeAuth();
    ({ prisma, tx } = makePrisma());
    invitations = new InvitationsService();
    audit = { record: vi.fn() } as unknown as AuditService;
  });

  function service(): AuthService {
    return new AuthService(auth, prisma, invitations, audit);
  }

  function validInvitation(email: string) {
    const token = invitations.generateToken();
    return {
      token,
      row: {
        id: 'inv1',
        email,
        role: 'installer',
        tokenHash: invitations.hashToken(token),
        usedAt: null,
        expiresAt: new Date(Date.now() + 3600_000),
      },
    };
  }

  it('links a verified account with a valid invitation', async () => {
    vi.mocked(auth.verifyIdToken).mockResolvedValue(VALID_ID_TOKEN);
    const inv = validInvitation('tecnico@tel.com');
    vi.mocked(prisma.invitation.findUnique).mockResolvedValue(inv.row as never);
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null); // uid not linked
    vi.mocked(tx.user.findUnique).mockResolvedValue({
      id: 'u1',
      email: 'tecnico@tel.com',
      firebaseUid: null,
      status: 'invited',
    } as never);
    vi.mocked(tx.user.update).mockResolvedValue({
      id: 'u1',
      email: 'tecnico@tel.com',
      name: 'Técnico',
      role: 'installer',
    } as never);

    const result = await service().linkAccount('idtoken', inv.token);
    expect(result.id).toBe('u1');
    expect(result.role).toBe('installer');
  });

  it('automatically links a verified invited Google account by matching email', async () => {
    vi.mocked(auth.verifyIdToken).mockResolvedValue(VALID_ID_TOKEN);
    vi.mocked(prisma.user.findUnique).mockResolvedValue(null); // uid not linked
    vi.mocked(tx.user.findUnique).mockResolvedValue({
      id: 'u1',
      email: 'tecnico@tel.com',
      firebaseUid: null,
      status: 'invited',
    } as never);
    vi.mocked(tx.invitation.findFirst).mockResolvedValue({
      id: 'inv1',
      email: 'tecnico@tel.com',
      usedAt: null,
      expiresAt: new Date(Date.now() + 3600_000),
    } as never);
    vi.mocked(tx.user.update).mockResolvedValue({
      id: 'u1',
      email: 'tecnico@tel.com',
      name: 'Técnico',
      role: 'installer',
    } as never);

    const result = await service().linkAccount('idtoken');
    expect(result.id).toBe('u1');
    expect(tx.invitation.updateMany).toHaveBeenCalledWith({
      where: { email: 'tecnico@tel.com', usedAt: null },
      data: { usedAt: expect.any(Date) },
    });
  });

  it('rejects an unverified email', async () => {
    vi.mocked(auth.verifyIdToken).mockResolvedValue(
      token({ uid: 'u', email: 'x@y.z', email_verified: false }),
    );
    await expect(service().linkAccount('idtoken', 'sometokenvalue')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rejects an invalid/unknown invitation', async () => {
    vi.mocked(auth.verifyIdToken).mockResolvedValue(VALID_ID_TOKEN);
    vi.mocked(prisma.invitation.findUnique).mockResolvedValue(null);
    await expect(service().linkAccount('idtoken', 'sometokenvalue')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rejects an expired invitation', async () => {
    vi.mocked(auth.verifyIdToken).mockResolvedValue(VALID_ID_TOKEN);
    const inv = validInvitation('tecnico@tel.com');
    vi.mocked(prisma.invitation.findUnique).mockResolvedValue({
      ...inv.row,
      expiresAt: new Date(Date.now() - 1000),
    } as never);
    await expect(service().linkAccount('idtoken', inv.token)).rejects.toThrow('expired');
  });

  it('rejects a used invitation', async () => {
    vi.mocked(auth.verifyIdToken).mockResolvedValue(VALID_ID_TOKEN);
    const inv = validInvitation('tecnico@tel.com');
    vi.mocked(prisma.invitation.findUnique).mockResolvedValue({
      ...inv.row,
      usedAt: new Date(),
    } as never);
    await expect(service().linkAccount('idtoken', inv.token)).rejects.toThrow('already been used');
  });

  it('rejects an email mismatch between token and invitation (no email-only linking)', async () => {
    vi.mocked(auth.verifyIdToken).mockResolvedValue(VALID_ID_TOKEN); // token email = tecnico@tel.com
    const inv = validInvitation('otro@tel.com'); // invitation for a different email
    vi.mocked(prisma.invitation.findUnique).mockResolvedValue(inv.row as never);
    await expect(service().linkAccount('idtoken', inv.token)).rejects.toThrow('does not match');
  });

  it('rejects when the Firebase uid is already linked to another user (account takeover)', async () => {
    vi.mocked(auth.verifyIdToken).mockResolvedValue(VALID_ID_TOKEN);
    const inv = validInvitation('tecnico@tel.com');
    vi.mocked(prisma.invitation.findUnique).mockResolvedValue(inv.row as never);
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: 'other',
      email: 'someone@else.com',
      firebaseUid: 'uid1',
    } as never);
    await expect(service().linkAccount('idtoken', inv.token)).rejects.toThrow(ConflictException);
  });

  it('rejects an invalid/revoked id token', async () => {
    const err = new Error('revoked') as Error & { code: string };
    err.code = 'auth/id-token-revoked';
    vi.mocked(auth.verifyIdToken).mockRejectedValue(err);
    await expect(service().linkAccount('idtoken', 'sometokenvalue')).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
