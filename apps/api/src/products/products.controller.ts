import { Controller, Get, Post, Patch, Param, Body, Query } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ProductsService } from './products.service';
import type { AuthUser } from '../common/types/auth-user';

@Controller('v1/products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @Roles('administrator', 'warehouse_manager')
  findAll(
    @Query('search') search?: string,
    @Query('sku') sku?: string,
    @Query('barcode') barcode?: string,
    @Query('qrContent') qrContent?: string,
    @Query('categoryId') categoryId?: string,
    @Query('active') active?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    // Distingue entre parámetro ausente (undefined), true y false.
    // - Parámetro ausente: no filtra por active (muestra todos los productos).
    // - 'true'/'1'/'yes': solo productos activos.
    // - 'false'/'0'/'no': solo productos inactivos.
    const activeBool =
      active === undefined
        ? undefined
        : active === 'true' || active === '1' || active === 'yes'
          ? true
          : active === 'false' || active === '0' || active === 'no'
            ? false
            : undefined;
    return this.productsService.findAll(
      search,
      barcode,
      qrContent,
      categoryId,
      activeBool,
      page ? Number(page) : undefined,
      pageSize ? Number(pageSize) : undefined,
    );
  }

  @Get(':id')
  @Roles('administrator', 'warehouse_manager')
  findById(@Param('id') id: string) {
    return this.productsService.findById(id);
  }

  @Post()
  @Roles('administrator')
  create(
    @Body()
    dto: {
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
    @CurrentUser() actor: AuthUser,
  ) {
    return this.productsService.create(dto, actor);
  }

  @Patch(':id')
  @Roles('administrator')
  update(
    @Param('id') id: string,
    @Body()
    dto: {
      name?: string;
      description?: string;
      categoryId?: string;
      requiresSerial?: boolean;
      active?: boolean;
      barcode?: string;
      qrContent?: string;
      unit?: string;
      minStock?: number;
    },
    @CurrentUser() actor: AuthUser,
  ) {
    return this.productsService.update(id, dto, actor);
  }
}
