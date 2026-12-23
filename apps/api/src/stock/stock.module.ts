import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { AssignmentsController, ReturnsController } from './assignments.controller';
import { AssignmentsService } from './assignments.service';
import { StockController } from './stock.controller';
import { StockService } from './stock.service';

@Module({
  imports: [AuditModule],
  controllers: [StockController, AssignmentsController, ReturnsController],
  providers: [StockService, AssignmentsService],
  exports: [StockService],
})
export class StockModule {}
