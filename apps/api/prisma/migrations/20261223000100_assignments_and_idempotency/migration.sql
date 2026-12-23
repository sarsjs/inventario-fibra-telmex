-- CreateEnum
CREATE TYPE "AssignmentStatus" AS ENUM ('open', 'closed');

-- AlterTable
ALTER TABLE "stock_movements" ADD COLUMN     "idempotency_key" TEXT;

-- CreateTable
CREATE TABLE "material_assignments" (
    "id" TEXT NOT NULL,
    "installer_id" TEXT NOT NULL,
    "created_by_id" TEXT NOT NULL,
    "warehouse_id" TEXT NOT NULL,
    "status" "AssignmentStatus" NOT NULL DEFAULT 'open',
    "notes" TEXT,
    "idempotency_key" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "material_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assignment_lines" (
    "id" TEXT NOT NULL,
    "assignment_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "serial_number_id" TEXT,
    "quantity" DECIMAL(65,30) NOT NULL,
    "consumed" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "returned" DECIMAL(65,30) NOT NULL DEFAULT 0,

    CONSTRAINT "assignment_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "material_consumptions" (
    "id" TEXT NOT NULL,
    "line_id" TEXT NOT NULL,
    "quantity" DECIMAL(65,30) NOT NULL,
    "recorded_by_id" TEXT NOT NULL,
    "idempotency_key" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "material_consumptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "material_returns" (
    "id" TEXT NOT NULL,
    "line_id" TEXT NOT NULL,
    "quantity" DECIMAL(65,30) NOT NULL,
    "returned_by_id" TEXT NOT NULL,
    "idempotency_key" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "material_returns_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "material_assignments_idempotency_key_key" ON "material_assignments"("idempotency_key");

-- CreateIndex
CREATE INDEX "material_assignments_installer_id_status_idx" ON "material_assignments"("installer_id", "status");

-- CreateIndex
CREATE INDEX "material_assignments_created_at_idx" ON "material_assignments"("created_at");

-- CreateIndex
CREATE INDEX "assignment_lines_assignment_id_idx" ON "assignment_lines"("assignment_id");

-- CreateIndex
CREATE UNIQUE INDEX "material_consumptions_idempotency_key_key" ON "material_consumptions"("idempotency_key");

-- CreateIndex
CREATE INDEX "material_consumptions_line_id_idx" ON "material_consumptions"("line_id");

-- CreateIndex
CREATE UNIQUE INDEX "material_returns_idempotency_key_key" ON "material_returns"("idempotency_key");

-- CreateIndex
CREATE INDEX "material_returns_line_id_idx" ON "material_returns"("line_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_movements_idempotency_key_key" ON "stock_movements"("idempotency_key");

-- AddForeignKey
ALTER TABLE "material_assignments" ADD CONSTRAINT "material_assignments_installer_id_fkey" FOREIGN KEY ("installer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_assignments" ADD CONSTRAINT "material_assignments_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_assignments" ADD CONSTRAINT "material_assignments_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_lines" ADD CONSTRAINT "assignment_lines_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "material_assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_lines" ADD CONSTRAINT "assignment_lines_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignment_lines" ADD CONSTRAINT "assignment_lines_serial_number_id_fkey" FOREIGN KEY ("serial_number_id") REFERENCES "serial_numbers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_consumptions" ADD CONSTRAINT "material_consumptions_line_id_fkey" FOREIGN KEY ("line_id") REFERENCES "assignment_lines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_consumptions" ADD CONSTRAINT "material_consumptions_recorded_by_id_fkey" FOREIGN KEY ("recorded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_returns" ADD CONSTRAINT "material_returns_line_id_fkey" FOREIGN KEY ("line_id") REFERENCES "assignment_lines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "material_returns" ADD CONSTRAINT "material_returns_returned_by_id_fkey" FOREIGN KEY ("returned_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
