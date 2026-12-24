import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface AuditEntry {
  actorId: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  detail?: Prisma.InputJsonValue;
  ip?: string;
}

/**
 * Append-only audit trail. `record` is the ONLY write path; there is no
 * controller/endpoint that updates or deletes audit rows. Never store tokens,
 * passwords or secrets here — `detail` carries safe metadata only.
 *
 * PostgreSQL-level protection (enforced when the DB is provisioned): the
 * application role is granted INSERT + SELECT on audit_logs but NOT UPDATE or
 * DELETE. See docs/security.md.
 */
@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  listRecent(take = 100) {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.min(200, Math.max(1, Math.floor(take))),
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
  }

  async record(entry: AuditEntry): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actorId: entry.actorId,
        actorEmail: entry.actorEmail,
        action: entry.action,
        targetType: entry.targetType,
        targetId: entry.targetId,
        detail: entry.detail ?? Prisma.JsonNull,
        ip: entry.ip,
      },
    });
  }
}
