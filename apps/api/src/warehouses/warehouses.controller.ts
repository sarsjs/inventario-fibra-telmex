import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { WarehousesService } from './warehouses.service';
import type { AuthUser } from '../common/types/auth-user';

@Controller('v1/warehouses')
export class WarehousesController {
  constructor(private svc: WarehousesService) {}

  @Get() @Roles('administrator', 'warehouse_manager') findAll() {
    return this.svc.findAll();
  }
  @Get(':id') @Roles('administrator', 'warehouse_manager') findById(@Param('id') id: string) {
    return this.svc.findById(id);
  }
  @Post() @Roles('administrator') create(
    @Body() d: { name: string; address?: string },
    @CurrentUser() a: AuthUser,
  ) {
    return this.svc.create(d, a);
  }
}
