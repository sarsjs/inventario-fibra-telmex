import { BadRequestException, Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import type { AuthUser } from '../common/types/auth-user';
import { AssignmentsService } from './assignments.service';
import { AssignmentIssueDto } from './dto/assignment-issue.dto';
import { AcknowledgeAssignmentDto } from './dto/acknowledge-assignment.dto';
import { ConsumeMaterialDto } from './dto/consume-material.dto';
import { ReturnMaterialDto } from './dto/return-material.dto';
import { ApproveReturnDto, RejectReturnDto } from './dto/review-return.dto';

@Controller('v1/assignments')
export class AssignmentsController {
  constructor(private readonly assignments: AssignmentsService) {}

  @Get('installers')
  @Roles('administrator', 'warehouse_manager')
  listInstallers() {
    return this.assignments.listInstallers();
  }

  @Get()
  @Roles('administrator', 'warehouse_manager', 'installer')
  list(@CurrentUser() actor: AuthUser) {
    return this.assignments.list(actor);
  }

  @Post()
  @Roles('administrator', 'warehouse_manager')
  issue(
    @Body() body: AssignmentIssueDto,
    @CurrentUser() actor: AuthUser,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    return this.assignments.issue(body, actor, idempotencyKey);
  }

  @Post(':id/acknowledge')
  @Roles('installer')
  acknowledge(
    @Param('id') id: string,
    @Body() body: AcknowledgeAssignmentDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.assignments.acknowledge(id, actor, body);
  }

  @Get('evidence/:kind/:id')
  @Roles('administrator', 'warehouse_manager', 'installer')
  evidenceUrl(
    @Param('kind') kind: 'assignment' | 'consumption' | 'return',
    @Param('id') id: string,
    @CurrentUser() actor: AuthUser,
  ) {
    if (!['assignment', 'consumption', 'return'].includes(kind))
      throw new BadRequestException('Invalid evidence type');
    return this.assignments.evidenceUrl(kind, id, actor);
  }

  @Post(':id/confirm')
  @Roles('administrator', 'warehouse_manager')
  confirm(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.assignments.confirm(id, actor);
  }

  @Post('lines/:lineId/consume')
  @Roles('administrator', 'warehouse_manager', 'installer')
  consume(
    @Param('lineId') lineId: string,
    @Body() body: ConsumeMaterialDto,
    @CurrentUser() actor: AuthUser,
    @Headers('idempotency-key') key?: string,
  ) {
    return this.assignments.consume(lineId, body, actor, key);
  }

  @Post('lines/:lineId/return')
  @Roles('administrator', 'warehouse_manager', 'installer')
  returnMaterial(
    @Param('lineId') lineId: string,
    @Body() body: ReturnMaterialDto,
    @CurrentUser() actor: AuthUser,
    @Headers('idempotency-key') key?: string,
  ) {
    return this.assignments.returnMaterial(lineId, body, actor, key);
  }
}

@Controller('v1/returns')
export class ReturnsController {
  constructor(private readonly assignments: AssignmentsService) {}

  @Get()
  @Roles('administrator', 'warehouse_manager', 'installer')
  list(@CurrentUser() actor: AuthUser) {
    return this.assignments.listReturns(actor);
  }

  @Post(':id/approve')
  @Roles('administrator', 'warehouse_manager')
  approve(@Param('id') id: string, @Body() body: ApproveReturnDto, @CurrentUser() actor: AuthUser) {
    return this.assignments.reviewReturn(id, 'approve', body.condition, body.notes, actor);
  }

  @Post(':id/reject')
  @Roles('administrator', 'warehouse_manager')
  reject(@Param('id') id: string, @Body() body: RejectReturnDto, @CurrentUser() actor: AuthUser) {
    return this.assignments.reviewReturn(id, 'reject', undefined, body.notes, actor);
  }
}
