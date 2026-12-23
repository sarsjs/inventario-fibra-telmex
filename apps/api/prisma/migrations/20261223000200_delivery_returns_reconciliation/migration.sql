-- CreateEnum
CREATE TYPE "ReturnStatus" AS ENUM ('pending', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "ReturnCondition" AS ENUM ('good', 'damaged', 'incomplete');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AssignmentStatus" ADD VALUE 'in_transit';
ALTER TYPE "AssignmentStatus" ADD VALUE 'pending_confirmation';

-- AlterTable
ALTER TABLE "material_assignments" ADD COLUMN     "installer_acknowledged_at" TIMESTAMP(3),
ADD COLUMN     "installer_acknowledged_by_id" TEXT,
ADD COLUMN     "manager_confirmed_at" TIMESTAMP(3),
ADD COLUMN     "manager_confirmed_by_id" TEXT;

-- AlterTable
ALTER TABLE "material_consumptions" ADD COLUMN     "latitude" DECIMAL(65,30),
ADD COLUMN     "longitude" DECIMAL(65,30),
ADD COLUMN     "work_order" TEXT;

-- AlterTable
ALTER TABLE "material_returns" ADD COLUMN     "condition" "ReturnCondition",
ADD COLUMN     "latitude" DECIMAL(65,30),
ADD COLUMN     "longitude" DECIMAL(65,30),
ADD COLUMN     "resolution_notes" TEXT,
ADD COLUMN     "reviewed_at" TIMESTAMP(3),
ADD COLUMN     "reviewed_by_id" TEXT,
ADD COLUMN     "status" "ReturnStatus" NOT NULL DEFAULT 'pending';

-- CreateIndex
CREATE INDEX "material_returns_status_created_at_idx" ON "material_returns"("status", "created_at");

-- AddForeignKey
ALTER TABLE "material_assignments" ADD CONSTRAINT "material_assignments_installer_acknowledged_by_id_fkey" FOREIGN KEY ("installer_acknowledged_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_assignments" ADD CONSTRAINT "material_assignments_manager_confirmed_by_id_fkey" FOREIGN KEY ("manager_confirmed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_returns" ADD CONSTRAINT "material_returns_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
