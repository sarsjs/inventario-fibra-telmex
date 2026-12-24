# Esquema de base de datos

El esquema Prisma define usuarios e invitaciones, auditoría, catálogo, almacenes, existencias, series, movimientos, entregas a instaladores, consumos y devoluciones. La definición completa está en `apps/api/prisma/schema.prisma`.

## Integridad implementada

- `serial_numbers.serial` es único globalmente.
- Asignaciones, consumos, devoluciones y movimientos admiten claves de idempotencia únicas.
- Emisión de material actualiza existencias, crea la asignación y registra el movimiento dentro de una transacción.
- Consumos y devoluciones se registran contra una línea asignada; la devolución aprobada restaura existencias.
- Una línea y su asignación se cierran cuando todas las unidades quedan consumidas o devueltas.
- Las operaciones se corrigen mediante nuevos movimientos, no borrando el historial.

## Respaldo y recuperación

La base de producción está en Supabase. Este repositorio no configura la política de respaldos de Supabase ni ejecuta restauraciones. Antes de usar el sistema como registro oficial, confirma en el proyecto Supabase que el plan tenga respaldos suficientes, identifica el último respaldo y prueba la restauración en un proyecto/base aislado. No ejecutes una restauración sobre producción para probarla.

## RLS y permisos de base

Las migraciones versionadas no habilitan RLS ni crean políticas. La API valida identidad y rol antes de acceder a PostgreSQL; esto no demuestra qué permisos tiene la conexión SQL real. Revisa en Supabase el usuario usado por `DATABASE_URL`, los privilegios de las tablas y cualquier política RLS antes de ampliar el uso.

## Aplicar migraciones

En una base existente, inspecciona el esquema y los datos antes de desplegar migraciones. Haz respaldo y confirma el estado de `_prisma_migrations`; no marques una migración como aplicada sin validar que sus cambios ya existen. `prisma migrate deploy` aplica migraciones pendientes y no debe usarse contra una base de estado desconocido.

## Datos iniciales

El script `apps/api/scripts/bootstrap-admin.ts` crea el primer administrador de manera controlada. No hay una semilla genérica de catálogo; productos, categorías y almacenes se administran desde la aplicación.
