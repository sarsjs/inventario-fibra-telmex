import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import type { AuthUser } from '../common/types/auth-user';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { EvidenceStorageService } from './evidence-storage.service';

type IssueLine = { productId: string; quantity: number; serialNumberId?: string };

@Injectable()
export class AssignmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly evidence: EvidenceStorageService,
  ) {}

  listInstallers() {
    return this.prisma.user.findMany({
      where: { role: 'installer', status: 'active' },
      select: { id: true, name: true, email: true },
      orderBy: { name: 'asc' },
    });
  }

  list(actor: AuthUser) {
    return this.prisma.materialAssignment.findMany({
      where: actor.role === 'installer' ? { installerId: actor.id } : undefined,
      include: {
        installer: { select: { id: true, name: true, email: true } },
        warehouse: true,
        lines: {
          include: { product: true, serialNumber: true, consumptions: true, returns: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async issue(
    dto: { installerId: string; warehouseId: string; notes?: string; lines: IssueLine[] },
    actor: AuthUser,
    idempotencyKey?: string,
  ) {
    if (
      !dto.installerId ||
      !dto.warehouseId ||
      !Array.isArray(dto.lines) ||
      dto.lines.length === 0
    ) {
      throw new BadRequestException('installerId, warehouseId and at least one line are required');
    }
    if (idempotencyKey && idempotencyKey.length > 200)
      throw new BadRequestException('Idempotency key is too long');
    if (idempotencyKey) {
      const prior = await this.prisma.materialAssignment.findUnique({
        where: { idempotencyKey },
        include: {
          lines: { include: { product: true, serialNumber: true } },
          installer: true,
          warehouse: true,
        },
      });
      if (prior) {
        const sameLines =
          prior.lines.length === dto.lines.length &&
          prior.lines.every((line, index) => {
            const requested = dto.lines[index];
            return (
              requested &&
              line.productId === requested.productId &&
              Number(line.quantity) === requested.quantity &&
              (line.serialNumberId ?? undefined) === requested.serialNumberId
            );
          });
        if (
          prior.installerId !== dto.installerId ||
          prior.warehouseId !== dto.warehouseId ||
          !sameLines
        ) {
          throw new ConflictException(
            'Idempotency key was already used for a different assignment',
          );
        }
        return prior;
      }
    }
    const installer = await this.prisma.user.findUnique({ where: { id: dto.installerId } });
    if (!installer || installer.role !== 'installer' || installer.status !== 'active')
      throw new BadRequestException('Installer is not active');

    const assignment = await this.prisma.$transaction(async (tx) => {
      const created = await tx.materialAssignment.create({
        data: {
          installerId: dto.installerId,
          createdById: actor.id,
          warehouseId: dto.warehouseId,
          status: 'in_transit',
          notes: dto.notes?.trim() || undefined,
          idempotencyKey,
        },
      });
      for (const line of dto.lines) {
        if (!Number.isFinite(line.quantity) || line.quantity <= 0)
          throw new BadRequestException('Every quantity must be positive and finite');
        const product = await tx.product.findUnique({ where: { id: line.productId } });
        if (!product || !product.active)
          throw new BadRequestException('Product is missing or inactive');
        if (product.requiresSerial && !line.serialNumberId)
          throw new BadRequestException(`A serial number is required for ${product.sku}`);
        if (line.serialNumberId && (line.quantity !== 1 || !product.requiresSerial))
          throw new BadRequestException('Serialized products must be issued one unit per serial');
        const quantity = new Prisma.Decimal(line.quantity);
        if (line.serialNumberId) {
          const serial = await tx.serialNumber.findUnique({ where: { id: line.serialNumberId } });
          if (
            !serial ||
            serial.productId !== line.productId ||
            serial.warehouseId !== dto.warehouseId ||
            serial.status !== 'available'
          ) {
            throw new ConflictException('Serial number is not available in this warehouse');
          }
          const reserved = await tx.serialNumber.updateMany({
            where: { id: serial.id, status: 'available', warehouseId: dto.warehouseId },
            data: { status: 'assigned' },
          });
          if (reserved.count !== 1)
            throw new ConflictException('Serial number was assigned by another operation');
        }
        const stock = await tx.stockItem.updateMany({
          where: {
            productId: line.productId,
            warehouseId: dto.warehouseId,
            quantity: { gte: quantity },
          },
          data: { quantity: { decrement: quantity } },
        });
        if (stock.count !== 1) throw new ConflictException(`Insufficient stock for ${product.sku}`);
        await tx.assignmentLine.create({
          data: {
            assignmentId: created.id,
            productId: line.productId,
            serialNumberId: line.serialNumberId,
            quantity,
          },
        });
        await tx.stockMovement.create({
          data: {
            type: 'exit',
            productId: line.productId,
            serialNumberId: line.serialNumberId,
            quantity,
            warehouseId: dto.warehouseId,
            actorId: actor.id,
            notes: `Issued to installer ${installer.email}`,
          },
        });
      }
      return tx.materialAssignment.findUniqueOrThrow({
        where: { id: created.id },
        include: {
          lines: { include: { product: true, serialNumber: true } },
          installer: true,
          warehouse: true,
        },
      });
    });
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'material_assignment.issue',
      targetType: 'material_assignment',
      targetId: assignment.id,
      detail: { installerId: dto.installerId, lineCount: dto.lines.length },
    });
    return assignment;
  }

  async acknowledge(
    id: string,
    actor: AuthUser,
    evidenceImage: { evidenceBase64: string; evidenceMimeType: string },
  ) {
    let uploadedPath: string | undefined;
    let assignment;
    try {
      assignment = await this.prisma.$transaction(async (tx) => {
        await tx.$queryRawUnsafe(
          'SELECT id FROM material_assignments WHERE id = $1 FOR UPDATE',
          id,
        );
        const current = await tx.materialAssignment.findUnique({
          where: { id },
          include: { installer: true, warehouse: true, lines: true },
        });
        if (!current || current.installerId !== actor.id || actor.role !== 'installer')
          throw new NotFoundException('Assignment not found');
        if (
          current.status === 'pending_confirmation' &&
          current.installerAcknowledgedById === actor.id
        )
          return current;
        if (current.status !== 'in_transit')
          throw new ConflictException('Assignment cannot be acknowledged in its current state');
        const image = this.evidence.decodeImage(
          evidenceImage.evidenceBase64,
          evidenceImage.evidenceMimeType,
        );
        uploadedPath = this.evidence.path('assignments', id, image.ext);
        await this.evidence.upload(uploadedPath, image.bytes, image.mimeType);
        return tx.materialAssignment.update({
          where: { id },
          data: {
            status: 'pending_confirmation',
            installerAcknowledgedAt: new Date(),
            installerAcknowledgedById: actor.id,
            evidencePath: uploadedPath,
          },
          include: { installer: true, warehouse: true, lines: true },
        });
      });
    } catch (error) {
      if (uploadedPath) await this.evidence.remove(uploadedPath).catch(() => undefined);
      throw error;
    }
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'material_assignment.acknowledge',
      targetType: 'material_assignment',
      targetId: id,
    });
    return assignment;
  }

  async confirm(id: string, actor: AuthUser) {
    if (actor.role !== 'administrator' && actor.role !== 'warehouse_manager')
      throw new NotFoundException('Assignment not found');
    const assignment = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRawUnsafe('SELECT id FROM material_assignments WHERE id = $1 FOR UPDATE', id);
      const current = await tx.materialAssignment.findUnique({
        where: { id },
        include: { installer: true, warehouse: true, lines: true },
      });
      if (!current) throw new NotFoundException('Assignment not found');
      if (current.status === 'open' && current.managerConfirmedById === actor.id) return current;
      if (current.status !== 'pending_confirmation')
        throw new ConflictException('Installer acknowledgement is required first');
      return tx.materialAssignment.update({
        where: { id },
        data: {
          status: 'open',
          managerConfirmedAt: new Date(),
          managerConfirmedById: actor.id,
        },
        include: { installer: true, warehouse: true, lines: true },
      });
    });
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'material_assignment.confirm',
      targetType: 'material_assignment',
      targetId: id,
    });
    return assignment;
  }

  listReturns(actor: AuthUser) {
    return this.prisma.materialReturn.findMany({
      where:
        actor.role === 'installer'
          ? { line: { assignment: { installerId: actor.id } } }
          : undefined,
      include: {
        line: {
          include: {
            product: true,
            serialNumber: true,
            assignment: { include: { installer: true, warehouse: true } },
          },
        },
        reviewedBy: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async reviewReturn(
    id: string,
    decision: 'approve' | 'reject',
    condition: 'good' | 'damaged' | 'incomplete' | undefined,
    notes: string | undefined,
    actor: AuthUser,
  ) {
    if (actor.role !== 'administrator' && actor.role !== 'warehouse_manager')
      throw new NotFoundException('Return not found');
    if (decision === 'approve' && !condition)
      throw new BadRequestException('Return condition is required for approval');
    const result = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRawUnsafe('SELECT id FROM material_returns WHERE id = $1 FOR UPDATE', id);
      const materialReturn = await tx.materialReturn.findUnique({
        where: { id },
        include: { line: { include: { assignment: true, product: true, serialNumber: true } } },
      });
      if (!materialReturn) throw new NotFoundException('Return not found');
      if (materialReturn.status !== 'pending')
        throw new ConflictException('Return was already reviewed');
      await tx.$queryRawUnsafe(
        'SELECT id FROM assignment_lines WHERE id = $1 FOR UPDATE',
        materialReturn.lineId,
      );
      const approved = decision === 'approve';
      const reviewed = await tx.materialReturn.update({
        where: { id },
        data: {
          status: approved ? 'approved' : 'rejected',
          condition: approved ? condition : undefined,
          reviewedById: actor.id,
          reviewedAt: new Date(),
          resolutionNotes: notes?.trim() || undefined,
        },
        include: { line: { include: { product: true, serialNumber: true, assignment: true } } },
      });
      if (!approved) return reviewed;

      const line = materialReturn.line;
      if (condition === 'good') {
        await tx.stockItem.upsert({
          where: {
            productId_warehouseId: {
              productId: line.productId,
              warehouseId: line.assignment.warehouseId,
            },
          },
          create: {
            productId: line.productId,
            warehouseId: line.assignment.warehouseId,
            quantity: materialReturn.quantity,
          },
          update: { quantity: { increment: materialReturn.quantity } },
        });
        if (line.serialNumberId)
          await tx.serialNumber.update({
            where: { id: line.serialNumberId },
            data: { status: 'available', warehouseId: line.assignment.warehouseId },
          });
        await tx.stockMovement.create({
          data: {
            type: 'entry',
            productId: line.productId,
            serialNumberId: line.serialNumberId,
            quantity: materialReturn.quantity,
            warehouseId: line.assignment.warehouseId,
            actorId: actor.id,
            notes: 'Approved good return',
          },
        });
      } else if (line.serialNumberId) {
        await tx.serialNumber.update({
          where: { id: line.serialNumberId },
          data: { status: 'damaged', warehouseId: line.assignment.warehouseId },
        });
      }

      await tx.assignmentLine.update({
        where: { id: line.id },
        data: { returned: { increment: materialReturn.quantity } },
      });
      const lines = await tx.assignmentLine.findMany({
        where: { assignmentId: line.assignmentId },
        select: { quantity: true, consumed: true, returned: true },
      });
      if (lines.every((item) => item.consumed.plus(item.returned).equals(item.quantity))) {
        await tx.materialAssignment.update({
          where: { id: line.assignmentId },
          data: { status: 'closed' },
        });
      }
      return reviewed;
    });
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: 'material_return.' + decision,
      targetType: 'material_return',
      targetId: id,
      detail: { condition: condition ?? null, notes: notes ?? null },
    });
    return result;
  }

  async evidenceUrl(kind: 'assignment' | 'consumption' | 'return', id: string, actor: AuthUser) {
    let ownerId: string | undefined;
    let path: string | null | undefined;
    if (kind === 'assignment') {
      const row = await this.prisma.materialAssignment.findUnique({
        where: { id },
        select: { installerId: true, evidencePath: true },
      });
      ownerId = row?.installerId;
      path = row?.evidencePath;
    } else if (kind === 'consumption') {
      const row = await this.prisma.materialConsumption.findUnique({
        where: { id },
        include: { line: { include: { assignment: { select: { installerId: true } } } } },
      });
      ownerId = row?.line.assignment.installerId;
      path = row?.evidencePath;
    } else {
      const row = await this.prisma.materialReturn.findUnique({
        where: { id },
        include: { line: { include: { assignment: { select: { installerId: true } } } } },
      });
      ownerId = row?.line.assignment.installerId;
      path = row?.evidencePath;
    }
    if (!path || !ownerId || (actor.role === 'installer' && ownerId !== actor.id))
      throw new NotFoundException('Evidence not found');
    return { url: await this.evidence.signedUrl(path) };
  }

  private async changeLine(
    id: string,
    quantityValue: number,
    actor: AuthUser,
    kind: 'consume' | 'return',
    details: {
      notes?: string;
      workOrder?: string;
      latitude?: number;
      longitude?: number;
      evidenceBase64: string;
      evidenceMimeType: string;
    },
    idempotencyKey?: string,
  ) {
    if (idempotencyKey && idempotencyKey.length > 200)
      throw new BadRequestException('Idempotency key is too long');
    const hasLatitude = details.latitude !== undefined;
    const hasLongitude = details.longitude !== undefined;
    if (
      hasLatitude !== hasLongitude ||
      (hasLatitude &&
        (!Number.isFinite(details.latitude) ||
          details.latitude! < -90 ||
          details.latitude! > 90 ||
          !Number.isFinite(details.longitude) ||
          details.longitude! < -180 ||
          details.longitude! > 180))
    ) {
      throw new BadRequestException(
        'Latitude and longitude must be supplied together within valid ranges',
      );
    }
    if (idempotencyKey) {
      const prior =
        kind === 'consume'
          ? await this.prisma.materialConsumption.findUnique({ where: { idempotencyKey } })
          : await this.prisma.materialReturn.findUnique({ where: { idempotencyKey } });
      if (prior) {
        if (prior.lineId !== id || Number(prior.quantity) !== quantityValue)
          throw new ConflictException('Idempotency key was already used for a different operation');
        return this.prisma.assignmentLine.findUniqueOrThrow({
          where: { id },
          include: { assignment: true, product: true, serialNumber: true },
        });
      }
    }
    if (!Number.isFinite(quantityValue) || quantityValue <= 0)
      throw new BadRequestException('Quantity must be positive and finite');
    const image = this.evidence.decodeImage(details.evidenceBase64, details.evidenceMimeType);
    const result = await (async () => {
      let uploadedPath: string | undefined;
      try {
        return await this.prisma.$transaction(async (tx) => {
          await tx.$queryRawUnsafe('SELECT id FROM assignment_lines WHERE id = $1 FOR UPDATE', id);
          const line = await tx.assignmentLine.findUnique({
            where: { id },
            include: { assignment: true, product: true, serialNumber: true },
          });
          if (!line) throw new NotFoundException('Assignment line not found');
          if (line.assignment.status !== 'open')
            throw new ConflictException('Assignment is already closed');
          if (actor.role === 'installer' && line.assignment.installerId !== actor.id)
            throw new NotFoundException('Assignment line not found');
          const quantity = new Prisma.Decimal(quantityValue);
          if (line.serialNumberId && quantityValue !== 1)
            throw new BadRequestException(
              'Serialized products must be recorded one unit at a time',
            );
          const pendingReturn = await tx.materialReturn.aggregate({
            where: { lineId: id, status: 'pending' },
            _sum: { quantity: true },
          });
          const remaining = line.quantity
            .minus(line.consumed)
            .minus(line.returned)
            .minus(pendingReturn._sum.quantity ?? new Prisma.Decimal(0));
          if (remaining.lessThan(quantity))
            throw new ConflictException('Quantity exceeds the unconsumed and unreturned balance');
          const evidencePath = this.evidence.path(
            kind === 'consume' ? 'consumptions' : 'returns',
            id,
            image.ext,
          );
          uploadedPath = evidencePath;
          await this.evidence.upload(evidencePath, image.bytes, image.mimeType);
          if (kind === 'consume') {
            if (line.serialNumberId)
              await tx.serialNumber.update({
                where: { id: line.serialNumberId },
                data: { status: 'consumed' },
              });
            await tx.materialConsumption.create({
              data: {
                lineId: id,
                quantity,
                recordedById: actor.id,
                idempotencyKey,
                evidencePath,
                workOrder: details.workOrder!.trim(),
                latitude: details.latitude,
                longitude: details.longitude,
                notes: details.notes?.trim() || undefined,
              },
            });
            await tx.assignmentLine.update({
              where: { id },
              data: { consumed: { increment: quantity } },
            });
          } else {
            await tx.materialReturn.create({
              data: {
                lineId: id,
                quantity,
                returnedById: actor.id,
                idempotencyKey,
                evidencePath,
                latitude: details.latitude,
                longitude: details.longitude,
                notes: details.notes?.trim() || undefined,
              },
            });
          }
          const updated = await tx.assignmentLine.findUniqueOrThrow({
            where: { id },
            include: { assignment: true, product: true, serialNumber: true },
          });
          if (
            kind === 'consume' &&
            updated.consumed.plus(updated.returned).equals(updated.quantity)
          ) {
            const lines = await tx.assignmentLine.findMany({
              where: { assignmentId: updated.assignmentId },
              select: { quantity: true, consumed: true, returned: true },
            });
            if (lines.every((item) => item.consumed.plus(item.returned).equals(item.quantity))) {
              await tx.materialAssignment.update({
                where: { id: updated.assignmentId },
                data: { status: 'closed' },
              });
            }
          }
          return updated;
        });
      } catch (error) {
        if (uploadedPath) await this.evidence.remove(uploadedPath).catch(() => undefined);
        throw error;
      }
    })();
    await this.audit.record({
      actorId: actor.id,
      actorEmail: actor.email,
      action: `material_assignment.${kind}`,
      targetType: 'assignment_line',
      targetId: id,
      detail: { quantity: quantityValue, notes: details.notes ?? null },
    });
    return result;
  }

  consume(
    id: string,
    details: {
      quantity: number;
      workOrder: string;
      notes?: string;
      latitude?: number;
      longitude?: number;
      evidenceBase64: string;
      evidenceMimeType: string;
    },
    actor: AuthUser,
    key?: string,
  ) {
    if (!details.workOrder?.trim()) throw new BadRequestException('Work order is required');
    return this.changeLine(id, details.quantity, actor, 'consume', details, key);
  }
  returnMaterial(
    id: string,
    details: {
      quantity: number;
      notes?: string;
      latitude?: number;
      longitude?: number;
      evidenceBase64: string;
      evidenceMimeType: string;
    },
    actor: AuthUser,
    key?: string,
  ) {
    return this.changeLine(id, details.quantity, actor, 'return', details, key);
  }
}
