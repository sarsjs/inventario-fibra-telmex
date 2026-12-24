import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AuditService } from '../audit/audit.service';
import type { AuthUser } from '../common/types/auth-user';
import { InvitationsService } from '../invitations/invitations.service';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

function makePrisma() {
  const tx = {
    user: { create: vi.fn(), count: vi.fn(), update: vi.fn(), findUnique: vi.fn() },
    invitation: { create: vi.fn(), updateMany: vi.fn() },
    $queryRaw: vi.fn(),
  };
  const prisma = {
    user: { findUnique: vi.fn(), findMany: vi.fn() },
    $transaction: vi.fn(async (fn: (t: unknown) => Promise<unknown>) => fn(tx)),
  };
  return { prisma: prisma as unknown as PrismaService, tx };
}

const ADMIN_ACTOR: AuthUser = {
  id: 'admin1',
  firebaseUid: 'admin-uid',
  email: 'admin@tel.com',
  role: 'administrator',
};

describe('UsersService', () => {
  it('create creates an invited user and returns a one-time invitation token', async () => {
    const { prisma, tx } = makePrisma();
    (prisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue(null);
    (tx.user.create as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: 'u1',
      firebaseUid: null,
      email: 'nuevo@tel.com',
      name: 'Nuevo',
      role: 'installer',
      status: 'invited',
      lastLoginAt: null,
      createdAt: new Date(),
    });

    const service = new UsersService(
      prisma,
      { record: vi.fn() } as unknown as AuditService,
      new InvitationsService(),
    );

    const result = await service.create(
      { email: 'nuevo@tel.com', name: 'Nuevo', role: 'installer' },
      ADMIN_ACTOR,
    );

    expect(result.user.status).toBe('invited');
    expect(result.invitationToken).toMatch(/^[0-9a-f]{64}$/);
    expect(tx.invitation.create).toHaveBeenCalled();
  });

  it('reissues a pending invitation and invalidates the previous token', async () => {
    const { prisma, tx } = makePrisma();
    (tx.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: 'u1',
      firebaseUid: null,
      email: 'nuevo@tel.com',
      name: 'Nuevo',
      role: 'installer',
      status: 'invited',
      lastLoginAt: null,
      createdAt: new Date(),
    });
    (tx.invitation.updateMany as ReturnType<typeof vi.fn>).mockResolvedValue({ count: 1 });
    (tx.invitation.create as ReturnType<typeof vi.fn>).mockResolvedValue({});

    const audit = { record: vi.fn() } as unknown as AuditService;
    const service = new UsersService(prisma, audit, new InvitationsService());
    const result = await service.reissueInvitation('u1', ADMIN_ACTOR);

    expect(result.user.status).toBe('invited');
    expect(result.invitationToken).toMatch(/^[0-9a-f]{64}$/);
    expect(tx.$queryRaw).toHaveBeenCalled();
    expect(tx.invitation.updateMany).toHaveBeenCalledWith({
      where: { email: 'nuevo@tel.com', usedAt: null },
      data: { usedAt: expect.any(Date) },
    });
    expect(tx.invitation.create).toHaveBeenCalled();
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'users.invitation.reissued', targetId: 'u1' }),
    );
  });

  it('rejects creating a duplicate email', async () => {
    const { prisma } = makePrisma();
    (prisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: 'existing',
      email: 'nuevo@tel.com',
    });

    const service = new UsersService(
      prisma,
      { record: vi.fn() } as unknown as AuditService,
      new InvitationsService(),
    );

    await expect(
      service.create({ email: 'nuevo@tel.com', name: 'Nuevo', role: 'installer' }, ADMIN_ACTOR),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects an administrator changing their own role or status (anti self-demotion)', async () => {
    const { prisma } = makePrisma();
    (prisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: 'admin1',
      firebaseUid: 'admin-uid',
      email: 'admin@tel.com',
      name: 'Admin',
      role: 'administrator',
      status: 'active',
      lastLoginAt: null,
      createdAt: new Date(),
    });

    const service = new UsersService(
      prisma,
      { record: vi.fn() } as unknown as AuditService,
      new InvitationsService(),
    );

    await expect(service.update('admin1', { role: 'installer' }, ADMIN_ACTOR)).rejects.toThrow(
      'You cannot change your own role or status',
    );
  });

  it('rejects removing the last active administrator (last-admin rule)', async () => {
    const { prisma, tx } = makePrisma();
    // Target: another active administrator.
    (prisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: 'admin2',
      firebaseUid: 'admin2-uid',
      email: 'admin2@tel.com',
      name: 'Admin 2',
      role: 'administrator',
      status: 'active',
      lastLoginAt: null,
      createdAt: new Date(),
    });
    // Concurrency-safe critical section returns 1 active admin left.
    (tx.user.count as ReturnType<typeof vi.fn>).mockResolvedValue(1);

    const service = new UsersService(
      prisma,
      { record: vi.fn() } as unknown as AuditService,
      new InvitationsService(),
    );

    await expect(service.update('admin2', { role: 'installer' }, ADMIN_ACTOR)).rejects.toThrow(
      'Cannot remove the last active administrator',
    );
    // The advisory lock must have been acquired inside the critical section.
    expect(tx.$queryRaw).toHaveBeenCalled();
    // No update should have happened.
    expect(tx.user.update).not.toHaveBeenCalled();
  });

  it('allows demoting an administrator when another active admin remains', async () => {
    const { prisma, tx } = makePrisma();
    (prisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: 'admin2',
      firebaseUid: 'admin2-uid',
      email: 'admin2@tel.com',
      name: 'Admin 2',
      role: 'administrator',
      status: 'active',
      lastLoginAt: null,
      createdAt: new Date(),
    });
    (tx.user.count as ReturnType<typeof vi.fn>).mockResolvedValue(2);
    (tx.user.update as ReturnType<typeof vi.fn>).mockResolvedValue({
      id: 'admin2',
      firebaseUid: 'admin2-uid',
      email: 'admin2@tel.com',
      name: 'Admin 2',
      role: 'installer',
      status: 'active',
      lastLoginAt: null,
      createdAt: new Date(),
    });

    const service = new UsersService(
      prisma,
      { record: vi.fn() } as unknown as AuditService,
      new InvitationsService(),
    );

    const updated = await service.update('admin2', { role: 'installer' }, ADMIN_ACTOR);
    expect(updated.role).toBe('installer');
  });
});
