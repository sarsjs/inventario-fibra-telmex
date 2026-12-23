import { Module } from '@nestjs/common';

/**
 * Prisma is wired in Fase 2, once DATABASE_URL is available.
 * It will provide a PrismaService built on @prisma/adapter-pg (driver adapter,
 * Prisma 7) and expose the generated client under src/generated/prisma.
 */
@Module({})
export class PrismaModule {}
