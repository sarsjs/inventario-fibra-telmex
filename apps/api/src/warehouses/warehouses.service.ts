import { Injectable, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import type { AuthUser } from '../common/types/auth-user';

@Injectable()
export class WarehousesService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  findAll() {
    return this.prisma.warehouse.findMany({ orderBy: { name: 'asc' } });
  }

  findById(id: string) {
    return this.prisma.warehouse.findUnique({
      where: { id },
      include: { stockItems: { include: { product: { include: { category: true } } } } },
    });
  }

  async create(dto: { name: string; address?: string }, actor: AuthUser) {
    const existing = await this.prisma.warehouse.findUnique({ where: { name: dto.name } });
    if (existing) throw new ConflictException('Warehouse name already exists');
    const w = await this.prisma.warehouse.create({ data: dto });
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'warehouse.create',
      targetType: 'warehouse',
      targetId: w.id,
      detail: { name: w.name },
    });
    return w;
  }
}
