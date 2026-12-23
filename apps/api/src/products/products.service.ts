import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import type { AuthUser } from '../common/types/auth-user';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async findAll() {
    return this.prisma.product.findMany({
      include: { category: true },
      orderBy: { name: 'asc' },
    });
  }

  async findById(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async create(
    data: {
      sku: string;
      name: string;
      description?: string;
      categoryId: string;
      requiresSerial?: boolean;
    },
    actor: AuthUser,
  ) {
    const existing = await this.prisma.product.findUnique({ where: { sku: data.sku } });
    if (existing) throw new ConflictException('SKU already exists');

    const product = await this.prisma.product.create({
      data: {
        sku: data.sku,
        name: data.name,
        description: data.description,
        categoryId: data.categoryId,
        requiresSerial: data.requiresSerial ?? false,
      },
      include: { category: true },
    });

    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'product.create',
      targetType: 'product',
      targetId: product.id,
      detail: { sku: product.sku, name: product.name },
    });

    return product;
  }

  async update(
    id: string,
    data: {
      name?: string;
      description?: string;
      categoryId?: string;
      requiresSerial?: boolean;
      active?: boolean;
    },
    actor: AuthUser,
  ) {
    await this.findById(id);
    const updated = await this.prisma.product.update({
      where: { id },
      data: { ...data },
      include: { category: true },
    });
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'product.update',
      targetType: 'product',
      targetId: id,
      detail: { name: updated.name },
    });
    return updated;
  }
}
