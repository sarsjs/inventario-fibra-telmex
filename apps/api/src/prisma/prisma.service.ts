import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    const url = process.env.DATABASE_URL;
    if (!url) {
      // Fase 1 without Supabase credentials: build a client with an empty
      // connection string so the app can boot; any real query will fail loudly.
      // Tests replace this provider with a mock, so only dev hits this path.
      super({ adapter: new PrismaPg({ connectionString: '' }) });
      this.logger.warn(
        'DATABASE_URL is not set — database access is unavailable until credentials are configured.',
      );
      return;
    }
    super({ adapter: new PrismaPg({ connectionString: url }) });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
