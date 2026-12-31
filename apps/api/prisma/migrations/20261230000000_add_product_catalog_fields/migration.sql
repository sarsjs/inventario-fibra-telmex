-- Add missing catalog fields to products table
-- Reconciles schema.prisma (Product model) with existing migrations.
--
-- Fields added:
--   barcode   TEXT?   @unique
--   qrContent TEXT?   @unique
--   unit      TEXT?
--   minStock  Decimal @default(0)
--
-- PostgreSQL-compatible. UNIQUE indexes on nullable columns allow multiple NULLs.
-- This migration must NOT be executed against Supabase or production.

-- AlterTable
ALTER TABLE "products" ADD COLUMN "barcode" TEXT;
ALTER TABLE "products" ADD COLUMN "qrContent" TEXT;
ALTER TABLE "products" ADD COLUMN "unit" TEXT;
ALTER TABLE "products" ADD COLUMN "minStock" DECIMAL(65,30) DEFAULT 0;

-- CreateIndex
CREATE UNIQUE INDEX "products_barcode_key" ON "products"("barcode");
CREATE UNIQUE INDEX "products_qrContent_key" ON "products"("qrContent");
