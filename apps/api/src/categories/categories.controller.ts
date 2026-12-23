import { Controller, Get, Post, Body } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CategoriesService } from './categories.service';
import type { AuthUser } from '../common/types/auth-user';

@Controller('v1/categories')
export class CategoriesController {
  constructor(private svc: CategoriesService) {}
  @Get() @Roles('administrator', 'warehouse_manager', 'installer') findAll() {
    return this.svc.findAll();
  }
  @Post() @Roles('administrator') create(
    @Body() d: { name: string; unit?: string },
    @CurrentUser() a: AuthUser,
  ) {
    return this.svc.create(d, a);
  }
}
