import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import type { AuthUser } from '../common/types/auth-user';

@Injectable()
export class CategoriesService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  findAll() {
    return this.prisma.category.findMany({ orderBy: { name: 'asc' } });
  }

  async create(dto: { name: string; unit?: string }, actor: AuthUser) {
    const cat = await this.prisma.category.create({ data: dto });
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'category.create',
      targetType: 'category',
      targetId: cat.id,
      detail: { name: cat.name },
    });
    return cat;
  }
}
