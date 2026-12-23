import { Controller, Get, Post, Query, Body } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { StockService } from './stock.service';
import type { AuthUser } from '../common/types/auth-user';

@Controller('v1/stock')
export class StockController {
  constructor(private svc: StockService) {}

  @Get() @Roles('administrator', 'warehouse_manager') getStock(@Query('warehouseId') wid?: string) {
    return this.svc.getStock(wid);
  }

  @Get('serials') @Roles('administrator', 'warehouse_manager') getSerials(
    @Query('productId') pid?: string,
    @Query('warehouseId') wid?: string,
  ) {
    return this.svc.getSerials(pid, wid);
  }

  @Post('entry')
  @Roles('administrator', 'warehouse_manager')
  addEntry(
    @Body() d: { productId: string; warehouseId: string; quantity: number; notes?: string },
    @CurrentUser() a: AuthUser,
  ) {
    return this.svc.addEntry(d, a);
  }

  @Post('serials')
  @Roles('administrator', 'warehouse_manager')
  addSerial(
    @Body() d: { productId: string; serial: string; warehouseId: string },
    @CurrentUser() a: AuthUser,
  ) {
    return this.svc.addSerial(d, a);
  }

  @Get('movements') @Roles('administrator', 'warehouse_manager') getMovements(
    @Query('productId') pid?: string,
  ) {
    return this.svc.getMovements(pid);
  }
}
