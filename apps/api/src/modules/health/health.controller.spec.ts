import { ServiceUnavailableException } from '@nestjs/common';
import { describe, it, expect, vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('reports ok only when the database responds', async () => {
    const prisma = { $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]) };
    const controller = new HealthController(prisma as unknown as PrismaService);
    const result = await controller.getHealth();

    expect(prisma.$queryRaw).toHaveBeenCalledOnce();
    expect(result.status).toBe('ok');
    expect(result.database).toBe('ok');
    expect(result.service).toBe('inventory-api');
    expect(typeof result.timestamp).toBe('string');
  });

  it('reports database unavailability without leaking connection details', async () => {
    const prisma = { $queryRaw: vi.fn().mockRejectedValue(new Error('private connection detail')) };
    const controller = new HealthController(prisma as unknown as PrismaService);

    await expect(controller.getHealth()).rejects.toThrow(ServiceUnavailableException);
    await expect(controller.getHealth()).rejects.toThrow('Database health check failed');
  });
});
