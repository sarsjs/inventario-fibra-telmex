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
