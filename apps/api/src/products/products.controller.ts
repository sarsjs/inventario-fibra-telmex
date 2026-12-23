import { Controller, Get, Post, Patch, Param, Body } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ProductsService } from './products.service';
import type { AuthUser } from '../common/types/auth-user';

@Controller('v1/products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @Roles('administrator', 'warehouse_manager')
  findAll() {
    return this.productsService.findAll();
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
    },
    @CurrentUser() actor: AuthUser,
  ) {
    return this.productsService.update(id, dto, actor);
  }
}
