import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { StockService } from './stock.service';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/types/auth-user';

const actor = { id: 'manager-1', email: 'manager@example.com' } as AuthUser;

function service() {
  const prisma = {
    product: { findUnique: vi.fn() },
    stockItem: { findMany: vi.fn(), upsert: vi.fn() },
    stockMovement: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn() },
    serialNumber: { create: vi.fn() },
    $transaction: vi.fn(),
  } as unknown as PrismaService;
  return {
    stock: new StockService(prisma, { record: vi.fn() } as unknown as AuditService),
    prisma,
  };
}

describe('StockService input validation', () => {
  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects invalid stock quantity %s before database writes',
    async (quantity) => {
      const { stock, prisma } = service();
      await expect(
        stock.addEntry({ productId: 'p1', warehouseId: 'w1', quantity }, actor),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.product.findUnique).not.toHaveBeenCalled();
      expect(prisma.$transaction).not.toHaveBeenCalled();
    },
  );

  it('rejects a blank serial before database writes', async () => {
    const { stock, prisma } = service();
    await expect(
      stock.addSerial({ productId: 'p1', warehouseId: 'w1', serial: '  ' }, actor),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.product.findUnique).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects a negative physical count before changing stock', async () => {
    const { stock, prisma } = service();
    await expect(
      stock.adjustStock(
        { productId: 'p1', warehouseId: 'w1', countedQuantity: -1, notes: 'count' },
        actor,
      ),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.product.findUnique).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('requires non-serial products to use quantity entry', async () => {
    const { stock, prisma } = service();
    vi.mocked(prisma.product.findUnique).mockResolvedValue({
      id: 'p1',
      active: true,
      requiresSerial: true,
    } as never);
    await expect(
      stock.addEntry({ productId: 'p1', warehouseId: 'w1', quantity: 1 }, actor),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
