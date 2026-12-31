import { ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ProductsService } from './products.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/types/auth-user';

type ProductMock = {
  findUnique: ReturnType<typeof vi.fn>;
  findMany: ReturnType<typeof vi.fn>;
  count: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
};

function makePrisma() {
  const product: ProductMock = {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  } as unknown as ProductMock;

  const prisma = {
    product,
    $transaction: vi.fn(async (arg: unknown) => {
      if (Array.isArray(arg)) {
        const [findManyCall, countCall] = arg as [Promise<unknown>, Promise<unknown>];
        const products = await findManyCall;
        const total = await countCall;
        return [products, total];
      }
      return (arg as (tx: { product: ProductMock }) => Promise<unknown>)({ product });
    }),
  } as unknown as PrismaService;

  return { prisma, product };
}

function makeAudit() {
  return { record: vi.fn() } as never;
}

function actor(): AuthUser {
  return { id: 'actor1', email: 'actor@telmex.com', role: 'administrator' } as AuthUser;
}

const baseProduct = {
  id: 'prod1',
  sku: 'ONT-ZTE-F670L',
  name: 'ONT ZTE F670L',
  description: null,
  barcode: null,
  qrContent: null,
  categoryId: 'cat1',
  category: { id: 'cat1', name: 'ONT', unit: 'piece' },
  requiresSerial: false,
  unit: 'piece',
  minStock: 0,
  active: true,
};

describe('ProductsService.findAll', () => {
  it('busca por SKU y devuelve resultados paginados', async () => {
    const { prisma, product } = makePrisma();
    product.findMany.mockResolvedValue([baseProduct]);
    product.count.mockResolvedValue(1);

    const svc = new ProductsService(prisma, makeAudit());
    const result = await svc.findAll('ONT-ZTE');

    expect(product.findMany).toHaveBeenCalled();
    expect(product.count).toHaveBeenCalled();
    expect(result.data).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(10);
    expect(result.totalPages).toBe(1);
  });

  it('busca por nombre y devuelve coincidencias', async () => {
    const { prisma, product } = makePrisma();
    product.findMany.mockResolvedValue([baseProduct]);
    product.count.mockResolvedValue(1);

    const svc = new ProductsService(prisma, makeAudit());
    await svc.findAll('ZTE F670L');

    const whereArg = product.findMany.mock.calls[0]?.[0]?.where;
    expect(whereArg?.OR).toBeDefined();
    const orClauses = (whereArg?.OR ?? []) as Array<{ name?: { contains: string; mode: string } }>;
    expect(
      orClauses.some((c) => c.name?.contains === 'ZTE F670L' && c.name?.mode === 'insensitive'),
    ).toBe(true);
  });

  it('busca por descripción y devuelve coincidencias', async () => {
    const productWithDesc = { ...baseProduct, description: 'ONT para fibra óptica FTTH' };
    const { prisma, product } = makePrisma();
    product.findMany.mockResolvedValue([productWithDesc]);
    product.count.mockResolvedValue(1);

    const svc = new ProductsService(prisma, makeAudit());
    const result = await svc.findAll('fibra óptica');

    expect(result.data).toHaveLength(1);
    expect(result.data[0]!.description).toBe('ONT para fibra óptica FTTH');
  });

  it('busca por código de barras y devuelve coincidencia exacta', async () => {
    const productWithBarcode = { ...baseProduct, barcode: '1234567890123' };
    const { prisma, product } = makePrisma();
    product.findMany.mockResolvedValue([productWithBarcode]);
    product.count.mockResolvedValue(1);

    const svc = new ProductsService(prisma, makeAudit());
    const result = await svc.findAll(undefined, '1234567890123');

    expect(result.data).toHaveLength(1);
    expect(result.data[0]!.barcode).toBe('1234567890123');
  });

  it('busca por contenido QR y devuelve coincidencia exacta', async () => {
    const productWithQr = { ...baseProduct, qrContent: 'https://inventario.telmex.com/p/1' };
    const { prisma, product } = makePrisma();
    product.findMany.mockResolvedValue([productWithQr]);
    product.count.mockResolvedValue(1);

    const svc = new ProductsService(prisma, makeAudit());
    const result = await svc.findAll(undefined, undefined, 'https://inventario.telmex.com/p/1');

    expect(result.data).toHaveLength(1);
    expect(result.data[0]!.qrContent).toBe('https://inventario.telmex.com/p/1');
  });

  it('búsqueda general no requiere coincidencia simultánea en todos los campos', async () => {
    const productQr = { ...baseProduct, id: 'p4', sku: 'GHI-000', qrContent: 'QR-SEARCH-TEST' };
    const { prisma, product } = makePrisma();
    product.findMany.mockResolvedValue([productQr]);
    product.count.mockResolvedValue(1);

    const svc = new ProductsService(prisma, makeAudit());
    const result = await svc.findAll('QR-SEARCH-TEST');

    expect(result.data.length).toBeGreaterThanOrEqual(1);
    expect(result.data.some((p) => p.qrContent === 'QR-SEARCH-TEST')).toBe(true);
  });

  it('filtra por categoría', async () => {
    const { prisma, product } = makePrisma();
    product.findMany.mockResolvedValue([baseProduct]);
    product.count.mockResolvedValue(1);

    const svc = new ProductsService(prisma, makeAudit());
    await svc.findAll(undefined, undefined, undefined, 'cat1');

    const whereArg = product.findMany.mock.calls[0]?.[0]?.where;
    expect(whereArg!.categoryId).toBe('cat1');
  });

  it('filtra por estado activo', async () => {
    const { prisma, product } = makePrisma();
    product.findMany.mockResolvedValue([baseProduct]);
    product.count.mockResolvedValue(1);

    const svc = new ProductsService(prisma, makeAudit());
    await svc.findAll(undefined, undefined, undefined, undefined, true);

    const whereArg = product.findMany.mock.calls[0]?.[0]?.where;
    expect(whereArg!.active).toBe(true);
  });

  it('no filtra por estado cuando active es undefined (muestra todos)', async () => {
    const { prisma, product } = makePrisma();
    product.findMany.mockResolvedValue([baseProduct, { ...baseProduct, id: 'p2', active: false }]);
    product.count.mockResolvedValue(2);

    const svc = new ProductsService(prisma, makeAudit());
    const result = await svc.findAll(undefined, undefined, undefined, undefined, undefined);

    const whereArg = product.findMany.mock.calls[0]?.[0]?.where;
    expect(whereArg?.active).toBeUndefined();
    expect(result.data).toHaveLength(2);
  });

  it('filtra solo productos inactivos cuando active es false', async () => {
    const inactive = { ...baseProduct, id: 'p2', active: false };
    const { prisma, product } = makePrisma();
    product.findMany.mockResolvedValue([inactive]);
    product.count.mockResolvedValue(1);

    const svc = new ProductsService(prisma, makeAudit());
    const result = await svc.findAll(undefined, undefined, undefined, undefined, false);

    const whereArg = product.findMany.mock.calls[0]?.[0]?.where;
    expect(whereArg!.active).toBe(false);
    expect(result.data).toHaveLength(1);
    expect(result.data[0]!.active).toBe(false);
  });

  it('pagina correctamente con page y pageSize', async () => {
    const { prisma, product } = makePrisma();
    product.findMany.mockResolvedValue([baseProduct]);
    product.count.mockResolvedValue(25);

    const svc = new ProductsService(prisma, makeAudit());
    const result = await svc.findAll(undefined, undefined, undefined, undefined, undefined, 2, 10);

    expect(result.page).toBe(2);
    expect(result.pageSize).toBe(10);
    expect(result.total).toBe(25);
    expect(result.totalPages).toBe(3);
    expect(product.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 10, take: 10 }));
  });
});

describe('ProductsService.create', () => {
  it('crea producto con campos opcionales en null cuando no se proporcionan', async () => {
    const { prisma, product } = makePrisma();
    product.findUnique.mockResolvedValue(null);
    product.create.mockResolvedValue({
      ...baseProduct,
      barcode: null,
      qrContent: null,
      unit: null,
      minStock: null,
    });

    const svc = new ProductsService(prisma, makeAudit());
    const result = await svc.create(
      { sku: 'NEW-001', name: 'Nuevo Producto', categoryId: 'cat1' },
      actor(),
    );

    expect(product.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          sku: 'NEW-001',
          name: 'Nuevo Producto',
          barcode: null,
          qrContent: null,
          unit: null,
          minStock: null,
        }),
      }),
    );
    expect(result.unit).toBeNull();
    expect(result.minStock).toBeNull();
  });

  it('rechaza stock mínimo negativo', async () => {
    const { prisma } = makePrisma();
    const svc = new ProductsService(prisma, makeAudit());

    await expect(
      svc.create({ sku: 'NEW-001', name: 'Test', categoryId: 'cat1', minStock: -5 }, actor()),
    ).rejects.toThrow(BadRequestException);
  });

  it('valida unicidad de SKU', async () => {
    const { prisma, product } = makePrisma();
    product.findUnique.mockResolvedValue(baseProduct);
    const svc = new ProductsService(prisma, makeAudit());

    await expect(
      svc.create({ sku: 'ONT-ZTE-F670L', name: 'Dup', categoryId: 'cat1' }, actor()),
    ).rejects.toThrow(ConflictException);
  });

  it('valida unicidad de barcode', async () => {
    const { prisma, product } = makePrisma();
    product.findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce(baseProduct);
    const svc = new ProductsService(prisma, makeAudit());

    await expect(
      svc.create(
        { sku: 'NEW-002', name: 'Test', categoryId: 'cat1', barcode: 'DUP-BARCODE' },
        actor(),
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('SKU 1468270 no permite requiresSerial falso', async () => {
    const { prisma, product } = makePrisma();
    product.findUnique.mockResolvedValue(null);
    const svc = new ProductsService(prisma, makeAudit());

    await expect(
      svc.create(
        { sku: '1468270', name: 'ONT HG8245H', categoryId: 'cat1', requiresSerial: false },
        actor(),
      ),
    ).rejects.toThrow(ConflictException);
  });
});

describe('ProductsService.update', () => {
  it('borra barcode explícitamente con null', async () => {
    const existing = { ...baseProduct, barcode: '1234567890123' };
    const { prisma, product } = makePrisma();
    product.findUnique.mockResolvedValue(existing);
    product.update.mockResolvedValue({ ...existing, barcode: null });

    const svc = new ProductsService(prisma, makeAudit());
    const result = await svc.update('prod1', { barcode: null }, actor());

    expect(product.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ barcode: null }),
      }),
    );
    expect(result.barcode).toBeNull();
  });

  it('conserva barcode cuando no se envía (undefined)', async () => {
    const existing = { ...baseProduct, barcode: '1234567890123' };
    const { prisma, product } = makePrisma();
    product.findUnique.mockResolvedValue(existing);
    product.update.mockResolvedValue(existing);

    const svc = new ProductsService(prisma, makeAudit());
    await svc.update('prod1', { name: 'Nuevo Nombre' }, actor());

    const updateCall = product.update.mock.calls[0]?.[0]?.data;
    expect(updateCall.barcode).toBeUndefined();
  });

  it('actualiza barcode con un string diferente al actual', async () => {
    const existing = { ...baseProduct, barcode: 'OLD-123' };
    const { prisma, product } = makePrisma();
    product.findUnique
      .mockResolvedValueOnce(existing) // findById
      .mockResolvedValueOnce(null); // barcode uniqueness check
    product.update.mockResolvedValue({ ...existing, barcode: 'NEW-456' });

    const svc = new ProductsService(prisma, makeAudit());
    const result = await svc.update('prod1', { barcode: 'NEW-456' }, actor());

    expect(result.barcode).toBe('NEW-456');
  });

  it('rechaza stock mínimo negativo en actualización', async () => {
    const { prisma, product } = makePrisma();
    product.findUnique.mockResolvedValue(baseProduct);
    const svc = new ProductsService(prisma, makeAudit());

    await expect(svc.update('prod1', { minStock: -1 }, actor())).rejects.toThrow(
      BadRequestException,
    );
  });

  it('SKU 1468270 fuerza requiresSerial true en cualquier actualización', async () => {
    const existing = { ...baseProduct, sku: '1468270', requiresSerial: true };
    const { prisma, product } = makePrisma();
    product.findUnique.mockResolvedValue(existing);
    product.update.mockResolvedValue({ ...existing, requiresSerial: true });

    const svc = new ProductsService(prisma, makeAudit());
    const result = await svc.update('prod1', { name: 'Nombre cambiado' }, actor());

    expect(product.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ requiresSerial: true }),
      }),
    );
    expect(result.requiresSerial).toBe(true);
  });

  it('SKU 1468270 rechaza requiresSerial false en actualización', async () => {
    const existing = { ...baseProduct, sku: '1468270', requiresSerial: true };
    const { prisma, product } = makePrisma();
    product.findUnique.mockResolvedValue(existing);
    const svc = new ProductsService(prisma, makeAudit());

    await expect(svc.update('prod1', { requiresSerial: false }, actor())).rejects.toThrow(
      ConflictException,
    );
  });

  it('lanza NotFoundException si el producto no existe', async () => {
    const { prisma, product } = makePrisma();
    product.findUnique.mockResolvedValue(null);
    const svc = new ProductsService(prisma, makeAudit());

    await expect(svc.update('inexistente', { name: 'X' }, actor())).rejects.toThrow(
      NotFoundException,
    );
  });
});
