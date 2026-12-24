import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { Prisma } from '../../generated/prisma/client';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../prisma/prisma.service';

export interface HealthStatus {
  service: string;
  status: 'ok';
  database: 'ok';
  timestamp: string;
}

@Controller('health')
@Public()
@SkipThrottle()
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getHealth(): Promise<HealthStatus> {
    try {
      await this.prisma.$queryRaw(Prisma.sql`SELECT 1`);
    } catch {
      throw new ServiceUnavailableException('Database health check failed');
    }

    return {
      service: 'inventory-api',
      status: 'ok',
      database: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}
