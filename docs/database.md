# Esquema de base de datos

El esquema Prisma actual define usuarios e invitaciones, auditoría, catálogo, almacenes, existencias, series, movimientos, entregas a instaladores, consumos y devoluciones. La definición completa está en `apps/api/prisma/schema.prisma`.

## Integridad implementada

- `serial_numbers.serial` es único globalmente.
- Las asignaciones, consumos, devoluciones y movimientos aceptan claves de idempotencia únicas.
- La emisión de material actualiza existencia, crea la asignación y registra el movimiento dentro de una transacción.
- Consumos y devoluciones se registran contra una línea asignada; la devolución aprobada restaura la existencia.
- Una línea y su asignación se cierran cuando todas las unidades quedaron consumidas o devueltas.
- Las migraciones mantienen el historial; las operaciones se corrigen mediante nuevos movimientos, no borrando el historial.
- Las rutas de migración están en `apps/api/prisma/migrations/`.

## Aplicar migraciones

En una base existente, inspecciona el esquema y los datos antes de desplegar migraciones. Haz respaldo y confirma el estado de `_prisma_migrations`; no marques una migración como aplicada sin validar que sus cambios ya existen. `prisma migrate deploy` aplica migraciones pendientes y no debe usarse contra una base de estado desconocido.

## Datos iniciales

El script `apps/api/scripts/bootstrap-admin.ts` crea el primer administrador de manera controlada. No hay una semilla genérica de catálogo; los productos, categorías y almacenes se administran mediante la aplicación.
