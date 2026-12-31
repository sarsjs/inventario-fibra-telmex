/**
 * Seed idempotente del Catálogo Maestro FTTH Telmex.
 *
 * Carga las categorías y los 26 productos del catálogo maestro en PostgreSQL
 * sin duplicar productos existentes, sin sobrescribir información modificada
 * por el administrador y sin alterar existencias ni crear movimientos de almacén.
 *
 * Reglas de idempotencia:
 *  - Las categorías se crean solo si no existen (por nombre único).
 *  - Los productos se crean solo si no existen (por SKU único).
 *  - Si un producto ya existe, NO se modifica ni se toca su stock.
 *  - No se registran movimientos de entrada/stock para estos productos.
 *  - El stock inicial de productos nuevos es 0 (la fotografía del catálogo no
 *    contiene cantidades de inventario).
 *
 * Uso:
 *   DATABASE_URL=... pnpm --filter @inventory/api exec tsx scripts/seed-catalog-master.ts
 *
 * No ejecutar contra Supabase ni producción sin revisión manual.
 */
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { CATALOG_MASTER_FTTH, CATALOG_MASTER_CATEGORIES } from '@inventory/shared';

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL no está definida. Abortando.');
    process.exit(1);
  }

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

  try {
    // 1. Crear categorías si no existen (idempotente por nombre único)
    console.log('=== Categorías del Catálogo Maestro ===');
    for (const catName of CATALOG_MASTER_CATEGORIES) {
      const existing = await prisma.category.findUnique({ where: { name: catName } });
      if (existing) {
        console.log(`  [YA EXISTE] ${catName}`);
      } else {
        const created = await prisma.category.create({ data: { name: catName, unit: 'piece' } });
        console.log(`  [CREADA] ${catName} (id: ${created.id})`);
      }
    }

    // 2. Crear productos si no existen (idempotente por SKU único)
    console.log('\n=== Productos del Catálogo Maestro ===');
    let creados = 0;
    let yaExisten = 0;

    for (const item of CATALOG_MASTER_FTTH) {
      const category = await prisma.category.findUnique({
        where: { name: item.category },
      });

      if (!category) {
        console.error(`  [ERROR] Categoría "${item.category}" no encontrada para SKU ${item.sku}`);
        continue;
      }

      const existing = await prisma.product.findUnique({ where: { sku: item.sku } });
      if (existing) {
        console.log(`  [YA EXISTE] ${item.sku} - ${item.name} (no se modificó)`);
        yaExisten++;
      } else {
        await prisma.product.create({
          data: {
            sku: item.sku,
            name: item.name,
            description: null,
            categoryId: category.id,
            requiresSerial: item.requiresSerial,
            unit: item.unit,
            minStock: 0,
            barcode: null,
            qrContent: null,
            active: true,
          },
        });
        console.log(`  [CREADO] ${item.sku} - ${item.name}`);
        creados++;
      }
    }

    console.log(`\n=== Resumen ===`);
    console.log(`  Creados: ${creados}`);
    console.log(`  Ya existían: ${yaExisten}`);
    console.log(`  Total procesados: ${CATALOG_MASTER_FTTH.length}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
