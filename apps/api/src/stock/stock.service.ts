import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/types/auth-user';

@Injectable()
export class StockService {
  constructor(
    private prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  getStock(warehouseId?: string) {
    return this.prisma.stockItem.findMany({
      where: warehouseId ? { warehouseId } : undefined,
      include: {
        product: { include: { category: true } },
        warehouse: true,
      },
      orderBy: { product: { name: 'asc' } },
    });
  }

  getSerials(productId?: string, warehouseId?: string) {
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

  getMovements(productId?: string) {
    return this.prisma.stockMovement.findMany({
      where: productId ? { productId } : undefined,
      include: { serialNumber: true },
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

  async getReconciliation(warehouseId?: string) {
    const rows = await this.prisma.stockItem.findMany({
      where: warehouseId ? { warehouseId } : undefined,
      include: { product: true, warehouse: true },
      orderBy: [{ warehouse: { name: 'asc' } }, { product: { name: 'asc' } }],
    });
    const serialGroups = await this.prisma.serialNumber.groupBy({
      by: ['productId', 'warehouseId'],
      where: { status: 'available', ...(warehouseId ? { warehouseId } : {}) },
      _count: { _all: true },
    });
    const counts = new Map(
      serialGroups.map((group) => [group.productId + ':' + group.warehouseId, group._count._all]),
    );
    return rows.map((row) => {
      const availableSerialCount = counts.get(row.productId + ':' + row.warehouseId) ?? 0;
      const quantity = Number(row.quantity);
      return {
        ...row,
        availableSerialCount: row.product.requiresSerial ? availableSerialCount : null,
        serialDifference: row.product.requiresSerial ? quantity - availableSerialCount : null,
      };
    });
  }

  async adjustStock(
    dto: { productId: string; warehouseId: string; countedQuantity: number; notes: string },
    actor: AuthUser,
    idempotencyKey?: string,
  ) {
    if (!Number.isFinite(dto.countedQuantity) || dto.countedQuantity < 0)
      throw new BadRequestException('Counted quantity must be a non-negative finite number');
    if (!dto.notes?.trim()) throw new BadRequestException('Adjustment reason is required');
    if (idempotencyKey && idempotencyKey.length > 200)
      throw new BadRequestException('Idempotency key is too long');
    if (idempotencyKey) {
      const prior = await this.prisma.stockMovement.findUnique({ where: { idempotencyKey } });
      if (prior) {
        if (
          prior.type !== 'adjustment' ||
          prior.productId !== dto.productId ||
          prior.warehouseId !== dto.warehouseId ||
          prior.notes !== 'Counted ' + dto.countedQuantity + ': ' + dto.notes.trim()
        ) {
          throw new BadRequestException('Idempotency key was already used for another operation');
        }
        return prior;
      }
    }
    const product = await this.prisma.product.findUnique({ where: { id: dto.productId } });
    if (!product || !product.active)
      throw new BadRequestException('Product is missing or inactive');
    const movement = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRawUnsafe(
        'SELECT id FROM stock_items WHERE product_id = $1 AND warehouse_id = $2 FOR UPDATE',
        dto.productId,
        dto.warehouseId,
      );
      const current = await tx.stockItem.findUnique({
        where: {
          productId_warehouseId: { productId: dto.productId, warehouseId: dto.warehouseId },
        },
      });
      const counted = new Prisma.Decimal(dto.countedQuantity);
      const previous = current?.quantity ?? new Prisma.Decimal(0);
      const delta = counted.minus(previous);
      if (delta.equals(0)) return null;
      await tx.stockItem.upsert({
        where: {
          productId_warehouseId: { productId: dto.productId, warehouseId: dto.warehouseId },
        },
        create: { productId: dto.productId, warehouseId: dto.warehouseId, quantity: counted },
        update: { quantity: counted },
      });
      return tx.stockMovement.create({
        data: {
          type: 'adjustment',
          productId: dto.productId,
          quantity: delta,
          warehouseId: dto.warehouseId,
          actorId: actor.id,
          notes: 'Counted ' + dto.countedQuantity + ': ' + dto.notes.trim(),
          idempotencyKey,
        },
      });
    });
    if (movement)
      await this.audit.record({
        actorId: actor.id,
        actorEmail: actor.email,
        action: 'stock.adjust',
        targetType: 'stock_item',
        targetId: dto.productId + ':' + dto.warehouseId,
        detail: {
          countedQuantity: dto.countedQuantity,
          reason: dto.notes.trim(),
          movementId: movement.id,
        },
      });
    return movement ?? { adjusted: false, quantity: dto.countedQuantity };
  }

  async addEntry(
    dto: { productId: string; warehouseId: string; quantity: number; notes?: string },
    actor: AuthUser,
    idempotencyKey?: string,
  ) {
    if (!Number.isFinite(dto.quantity) || dto.quantity <= 0) {
      throw new BadRequestException('Quantity must be a positive finite number');
    }
    if (idempotencyKey && idempotencyKey.length > 200)
      throw new BadRequestException('Idempotency key is too long');
    const product = await this.prisma.product.findUnique({ where: { id: dto.productId } });
    if (!product || !product.active || product.requiresSerial)
      throw new BadRequestException(
        'Product is missing, inactive, or requires individual serial registration',
      );
    if (idempotencyKey) {
      const prior = await this.prisma.stockMovement.findUnique({ where: { idempotencyKey } });
      if (prior) {
        if (
          prior.type !== 'entry' ||
          prior.productId !== dto.productId ||
          prior.warehouseId !== dto.warehouseId ||
          Number(prior.quantity) !== dto.quantity
        ) {
          throw new BadRequestException(
            'Idempotency key was already used for a different stock operation',
          );
        }
        return prior;
      }
    }
    const [movement] = await this.prisma.$transaction([
      this.prisma.stockMovement.create({
        data: {
          type: 'entry',
          productId: dto.productId,
          quantity: dto.quantity,
          warehouseId: dto.warehouseId,
          actorId: actor.id,
          notes: dto.notes,
          idempotencyKey,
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
    idempotencyKey?: string,
  ) {
    if (!dto.serial?.trim()) throw new BadRequestException('Serial is required');
    if (idempotencyKey && idempotencyKey.length > 200)
      throw new BadRequestException('Idempotency key is too long');
    const product = await this.prisma.product.findUnique({ where: { id: dto.productId } });
    if (!product || !product.active || !product.requiresSerial)
      throw new BadRequestException('Product is missing, inactive, or does not use serial numbers');
    dto = { ...dto, serial: dto.serial.trim() };
    if (idempotencyKey) {
      const prior = await this.prisma.stockMovement.findUnique({
        where: { idempotencyKey },
        include: { serialNumber: true },
      });
      if (prior?.serialNumber) {
        if (
          prior.type !== 'entry' ||
          prior.productId !== dto.productId ||
          prior.warehouseId !== dto.warehouseId ||
          prior.serialNumber.serial !== dto.serial
        ) {
          throw new BadRequestException(
            'Idempotency key was already used for a different stock operation',
          );
        }
        return prior.serialNumber;
      }
    }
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
          idempotencyKey,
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
