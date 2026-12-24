import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service';
import { AuditService } from './audit.service';

describe('AuditService', () => {
  it('returns recent audit records with a bounded result count', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const service = new AuditService({ auditLog: { findMany } } as unknown as PrismaService);

    await service.listRecent(500);

    expect(findMany).toHaveBeenCalledWith({
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        actorEmail: true,
        action: true,
        targetType: true,
        targetId: true,
        detail: true,
        createdAt: true,
      },
    });
  });
});
