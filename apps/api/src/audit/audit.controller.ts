import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { AuditService } from './audit.service';

@Controller('v1/audit')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @Roles('administrator')
  list(@Query('limit') limit?: string) {
    const parsed = Number(limit ?? 100);
    const take = Number.isFinite(parsed) ? parsed : 100;
    return this.audit.listRecent(take);
  }
}
