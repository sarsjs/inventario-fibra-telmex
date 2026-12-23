# Flujos de trabajo (diseño objetivo)

## Entrada de material

1. Encargado escanea QR/barcode del proveedor o el serial del ítem.
2. Alta/confirmación en `seriales` (o `lotes`/`existencias` si es a granel),
   estado `en_almacen`.
3. Movimiento de entrada (con GPS, fecha, usuario).
4. Serial duplicado → alerta (antifraude).

## Entrega a instalador

1. Encargado crea `entrega` (selecciona instalador e ítems).
2. Transacción: seriales → `asignado`/`en_transito`; existencias reservadas.
3. Instalador acusa recibo (foto + GPS + firma) → `entregada`.
4. Doble acuse: encargado confirma el acta. Sin ambos → queda `en_transito`.

## Consumo / instalación

Instalador registra `consumo` (orden de trabajo, foto, GPS); serial →
`consumido`/`en_uso`.

## Devolución

1. Instalador crea `devolucion` (total/parcial) con motivo y evidencia.
2. Encargado valida estado (bueno/dañado/incompleto) y aprueba.
3. Serial → `en_almacen` o `dañado`; existencias reintegradas.

## Cierre / conciliación

Reporte entradas − salidas − consumos − pérdidas vs existencias; diferencias
generan movimiento de ajuste (auditado).
