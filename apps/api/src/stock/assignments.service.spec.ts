import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AuditService } from '../audit/audit.service';
import type { AuthUser } from '../common/types/auth-user';
import type { PrismaService } from '../prisma/prisma.service';
import { AssignmentsService } from './assignments.service';
import type { EvidenceStorageService } from './evidence-storage.service';

function setup() {
  const prisma = {
    user: { findMany: vi.fn(), findUnique: vi.fn() },
    materialAssignment: { findMany: vi.fn(), findUnique: vi.fn() },
    assignmentLine: { findUnique: vi.fn() },
    materialConsumption: { findUnique: vi.fn() },
    materialReturn: { findUnique: vi.fn() },
    $transaction: vi.fn(),
  } as unknown as PrismaService;
  const audit = { record: vi.fn() } as unknown as AuditService;
  const evidence = {} as EvidenceStorageService;
  return { service: new AssignmentsService(prisma, audit, evidence), prisma };
}

describe('AssignmentsService', () => {
  it('rejects empty assignments before querying or changing inventory', async () => {
    const { service, prisma } = setup();
    const actor = {
      id: 'manager',
      email: 'manager@example.com',
      role: 'warehouse_manager',
    } as AuthUser;
    await expect(
      service.issue({ installerId: 'installer', warehouseId: 'warehouse', lines: [] }, actor),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects invalid consumption quantity %s before opening a transaction',
    async (quantity) => {
      const { service, prisma } = setup();
      const actor = {
        id: 'installer',
        email: 'installer@example.com',
        role: 'installer',
      } as AuthUser;
      await expect(
        service.consume(
          'line-1',
          { quantity, workOrder: 'OT-1', evidenceBase64: 'x', evidenceMimeType: 'image/jpeg' },
          actor,
        ),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    },
  );

  it('requires a work order before recording consumption', async () => {
    const { service, prisma } = setup();
    const actor = {
      id: 'installer',
      email: 'installer@example.com',
      role: 'installer',
    } as AuthUser;
    expect(() =>
      service.consume(
        'line-1',
        { quantity: 1, workOrder: ' ', evidenceBase64: 'x', evidenceMimeType: 'image/jpeg' },
        actor,
      ),
    ).toThrow(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects partial or out-of-range coordinates before a write', async () => {
    const { service, prisma } = setup();
    const actor = {
      id: 'installer',
      email: 'installer@example.com',
      role: 'installer',
    } as AuthUser;
    await expect(
      service.consume(
        'line-1',
        {
          quantity: 1,
          workOrder: 'OT-1',
          latitude: 100,
          evidenceBase64: 'x',
          evidenceMimeType: 'image/jpeg',
        },
        actor,
      ),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('limits an installer listing to that installer', () => {
    const { service, prisma } = setup();
    const actor = {
      id: 'installer-1',
      email: 'installer@example.com',
      role: 'installer',
    } as AuthUser;
    service.list(actor);
    expect(prisma.materialAssignment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { installerId: 'installer-1' } }),
    );
  });
});
