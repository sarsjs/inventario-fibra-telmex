import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/types/auth-user';

@Injectable()
export class StockService {
  constructor(private prisma: PrismaService) {}

  findAll(warehouseId?: string) {
    return this.prisma.stockItem.findMany({
      where: warehouseId ? { warehouseId } : undefined,
      include: {
        product: { include: { category: true } },
        warehouse: true,
      },
      orderBy: { product: { name: 'asc' } },
    });
  }

  findSerials(productId?: string, warehouseId?: string) {
    return this.prisma.serialNumber.findMany({
      where: {
        ...(productId ? { productId } : {}),
        ...(warehouseId ? { warehouseId } : {}),
      },
      include: { product: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  findMovements(limit = 50) {
    return this.prisma.stockMovement.findMany({
      include: { serialNumber: true },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async addEntry(
    dto: { productId: string; warehouseId: string; quantity: number; notes?: string },
    actor: AuthUser,
  ) {
    const [movement] = await this.prisma.$transaction([
      this.prisma.stockMovement.create({
        data: {
          type: 'entry',
          productId: dto.productId,
          quantity: dto.quantity,
          warehouseId: dto.warehouseId,
          actorId: actor.id,
          notes: dto.notes,
        },
      }),
      this.prisma.stockItem.upsert({
        where: {
          productId_warehouseId: { productId: dto.productId, warehouseId: dto.warehouseId },
        },
        create: { productId: dto.productId, warehouseId: dto.warehouseId, quantity: dto.quantity },
        update: { quantity: { increment: dto.quantity } },
      }),
    ]);
    return movement;
  }

  async addSerial(
    dto: { productId: string; serial: string; warehouseId: string },
    actor: AuthUser,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const sn = await tx.serialNumber.create({ data: dto });
      await tx.stockMovement.create({
        data: {
          type: 'entry',
          productId: dto.productId,
          serialNumberId: sn.id,
          quantity: 1,
          warehouseId: dto.warehouseId,
          actorId: actor.id,
          notes: `Serial ${dto.serial} registered`,
        },
      });
      await tx.stockItem.upsert({
        where: {
          productId_warehouseId: { productId: dto.productId, warehouseId: dto.warehouseId },
        },
        create: { productId: dto.productId, warehouseId: dto.warehouseId, quantity: 1 },
        update: { quantity: { increment: 1 } },
      });
      return sn;
    });
  }
}
