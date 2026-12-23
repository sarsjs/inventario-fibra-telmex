import { Controller, Get, Post, Query, Body, Headers } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { StockService } from './stock.service';
import type { AuthUser } from '../common/types/auth-user';
import { StockAdjustDto } from './dto/stock-adjust.dto';
import { StockEntryDto } from './dto/stock-entry.dto';
import { AddSerialDto } from './dto/add-serial.dto';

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

  @Get('reconciliation')
  @Roles('administrator', 'warehouse_manager')
  getReconciliation(@Query('warehouseId') warehouseId?: string) {
    return this.svc.getReconciliation(warehouseId);
  }

  @Post('adjust')
  @Roles('administrator', 'warehouse_manager')
  adjust(
    @Body() body: StockAdjustDto,
    @CurrentUser() actor: AuthUser,
    @Headers('idempotency-key') key?: string,
  ) {
    return this.svc.adjustStock(body, actor, key);
  }

  @Post('entry')
  @Roles('administrator', 'warehouse_manager')
  addEntry(
    @Body() d: StockEntryDto,
    @CurrentUser() a: AuthUser,
    @Headers('idempotency-key') key?: string,
  ) {
    return this.svc.addEntry(d, a, key);
  }

  @Post('serials')
  @Roles('administrator', 'warehouse_manager')
  addSerial(
    @Body() d: AddSerialDto,
    @CurrentUser() a: AuthUser,
    @Headers('idempotency-key') key?: string,
  ) {
    return this.svc.addSerial(d, a, key);
  }

  @Get('movements') @Roles('administrator', 'warehouse_manager') getMovements(
    @Query('productId') pid?: string,
  ) {
    return this.svc.getMovements(pid);
  }
}
