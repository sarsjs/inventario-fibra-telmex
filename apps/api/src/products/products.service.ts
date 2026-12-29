import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import type { AuthUser } from '../common/types/auth-user';
import type { Prisma } from '../generated/prisma/client';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async findAll(
    search?: string,
    barcode?: string,
    qrContent?: string,
    categoryId?: string,
    active?: boolean,
    page?: number,
    pageSize?: number,
  ) {
    const where: Prisma.ProductWhereInput = {};

    // Búsqueda general: OR en cualquiera de los campos de texto
    if (search) {
      where.OR = [
        { sku: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { barcode: { contains: search, mode: 'insensitive' } },
        { qrContent: { contains: search, mode: 'insensitive' } },
      ];
    } else {
      // Filtros específicos exactos (sin búsqueda general)
      if (barcode) {
        where.barcode = barcode;
      }
      if (qrContent) {
        where.qrContent = qrContent;
      }
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }
    if (active !== undefined) {
      where.active = active;
    }

    const currentPage = page ?? 1;
    const currentPageSize = pageSize ?? 10;

    const [products, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include: { category: true },
        orderBy: { name: 'asc' },
        skip: (currentPage - 1) * currentPageSize,
        take: currentPageSize,
      }),
      this.prisma.product.count({ where }),
    ]);

    const totalPages = Math.ceil(total / currentPageSize);

    return {
      data: products,
      total,
      page: currentPage,
      pageSize: currentPageSize,
      totalPages,
    };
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
      barcode?: string;
      qrContent?: string;
      unit?: string;
      minStock?: number;
    },
    actor: AuthUser,
  ) {
    if (data.minStock !== undefined && data.minStock !== null && data.minStock < 0) {
      throw new BadRequestException('El stock mínimo no puede ser negativo');
    }

    const existing = await this.prisma.product.findUnique({ where: { sku: data.sku } });
    if (existing) throw new ConflictException('SKU already exists');

    if (data.barcode) {
      const existingBarcode = await this.prisma.product.findUnique({
        where: { barcode: data.barcode },
      });
      if (existingBarcode) throw new ConflictException('Barcode already exists');
    }

    if (data.qrContent) {
      const existingQr = await this.prisma.product.findUnique({
        where: { qrContent: data.qrContent },
      });
      if (existingQr) throw new ConflictException('QR content already exists');
    }

    if (data.sku === '1468270' && data.requiresSerial === false) {
      throw new ConflictException('No se puede crear el SKU 1468270 con requiresSerial: false');
    }

    const product = await this.prisma.product.create({
      data: {
        sku: data.sku,
        name: data.name,
        description: data.description,
        barcode: data.barcode ?? null,
        qrContent: data.qrContent ?? null,
        unit: data.unit ?? null,
        minStock: data.minStock ?? null,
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
      barcode?: string | null;
      qrContent?: string | null;
      unit?: string | null;
      minStock?: number | null;
    },
    actor: AuthUser,
  ) {
    if (data.minStock !== undefined && data.minStock !== null && data.minStock < 0) {
      throw new BadRequestException('El stock mínimo no puede ser negativo');
    }

    const existingProduct = await this.findById(id);

    if (data.categoryId !== undefined) {
      await this.validateCategory(data.categoryId);
    }

    if (typeof data.barcode === 'string' && data.barcode !== existingProduct.barcode) {
      const existingBarcode = await this.prisma.product.findUnique({
        where: { barcode: data.barcode },
      });
      if (existingBarcode) throw new ConflictException('Barcode already exists');
    }

    if (typeof data.qrContent === 'string' && data.qrContent !== existingProduct.qrContent) {
      const existingQr = await this.prisma.product.findUnique({
        where: { qrContent: data.qrContent },
      });
      if (existingQr) throw new ConflictException('QR content already exists');
    }

    const existingSku = existingProduct.sku;

    let requiresSerialValue: boolean | undefined;

    if (existingSku === '1468270') {
      if (data.requiresSerial === false) {
        throw new ConflictException(
          'No se puede desactivar la serialización para el SKU 1468270 (ONT HG8245H Q2)',
        );
      }
      requiresSerialValue = true;
    } else {
      requiresSerialValue = data.requiresSerial ?? existingProduct.requiresSerial;
    }

    const updateData: Prisma.ProductUncheckedUpdateInput = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.barcode !== undefined) updateData.barcode = data.barcode;
    if (data.qrContent !== undefined) updateData.qrContent = data.qrContent;
    if (data.unit !== undefined) updateData.unit = data.unit;
    if (data.minStock !== undefined) updateData.minStock = data.minStock;
    if (data.categoryId !== undefined) updateData.categoryId = data.categoryId;
    if (requiresSerialValue !== undefined) updateData.requiresSerial = requiresSerialValue;
    if (data.active !== undefined) updateData.active = data.active;

    const updated = await this.prisma.product.update({
      where: { id },
      data: updateData,
      include: { category: true },
    });

    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'product.update',
      targetType: 'product',
      targetId: id,
      detail: { name: updated.name, sku: updated.sku },
    });

    return updated;
  }

  async validateCategory(categoryId: string) {
    const category = await this.prisma.category.findUnique({
      where: { id: categoryId },
    });
    if (!category) {
      throw new NotFoundException('Categoría no encontrada');
    }
    const categoriasPermitidas = ['ONT', 'Fibra óptica', 'Conectividad', 'Instalación'];
    if (!categoriasPermitidas.includes(category.name)) {
      throw new BadRequestException(
        `Categoría "${category.name}" no es válida. Categorías permitidas: ${categoriasPermitidas.join(', ')}`,
      );
    }
  }
}
