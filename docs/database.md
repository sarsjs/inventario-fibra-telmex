# Modelo de base de datos (diseño objetivo, Fase 2)

Modelo completo que se incorpora en Fase 2 (en Fase 0 solo existe `User` +
`Role` para validar el pipeline de Prisma).

- **users** — id, firebaseUid (unique), email (unique), nombre, telefono, rol,
  almacenId, activo.
- **almacenes** — id, nombre, direccion, lat, lon, activo.
- **categorias** — id, nombre, unidad, requiereSerie (bool).
- **productos** — id, sku (unique), nombre, categoriaId, requiereSerie, activo.
- **seriales** — id, productoId, numeroSerie (UNIQUE global), estado
  (estado máquina: en_almacen → asignado → en_uso / devuelto / perdido /
  dañado / consumido), almacenId, hashSerie.
- **existencias** — productoId + almacenId (PK compuesta), cantidad,
  cantidadReservada.
- **lotes** — id, productoId, numeroLote, cantidad, almacenId.
- **movimientos** — append-only; tipo (entrada/salida/entrega/devolucion/
  consumo/ajuste/transferencia/perdida), producto/serial/lote, cantidad,
  orígen/destino, usuarioId, gps, idempotencyKey.
- **entregas** + **detalle_entrega** — estado máquina con doble acuse
  (encargado + instalador), evidencia con hash, GPS.
- **devoluciones** + **detalle_devolucion** — total/parcial, validación de
  estado (bueno/dañado/incompleto), aprobación.
- **consumos** — instalador, orden de trabajo, GPS, foto.
- **evidencias** — tipo + referencia + url + hashSha256 + gps + deviceId.
- **auditoria** — append-only, antes/despues (jsonb), usuario, ip, deviceId.

## Restricciones de integridad (resumen de I1–I4)

- I1: `seriales.numeroSerie` UNIQUE global.
- I2: una serie en estado asignado/en_transito no puede entrar en dos entregas
  activas (máquina de estados + transacción).
- I3: crear/cerrar entrega y devolución en transacción atómica (`$transaction`).
- I4: correcciones por movimiento compensatorio; nunca UPDATE de movimientos.

## Implemented material assignment records

The current Prisma schema includes `MaterialAssignment`, `AssignmentLine`,
`MaterialConsumption`, and `MaterialReturn`. Issuing material decreases the
warehouse balance in the same transaction as assignment creation and movement
recording. Consumption and returns are recorded against a line; returns restore
the warehouse balance. A line and its assignment close when all issued units
are either consumed or returned. Idempotency keys are unique for assignment,
consumption, return, and stock movement writes.

The repository had no migration history before these changes. The migration
folder contains an initial schema baseline and three additive migrations.
Fresh databases apply all four. For an existing database already created from
the pre-inventory Prisma schema, inspect the schema and data first, mark only
the baseline as applied, then run prisma migrate deploy. Do not run this
against an unknown database state; keep a backup. No data rows are deleted by
these migrations.
