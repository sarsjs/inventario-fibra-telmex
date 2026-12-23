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

## Estado actual de implementación

El flujo básico ya está implementado: almacén/administrador entrega existencias
o series disponibles a un instalador; el instalador registra consumo o devuelve
sobrantes; el sistema cierra la asignación cuando cada unidad queda consumida o
devuelta. Las escrituras se validan en el backend, operan dentro de
transacciones y aceptan `Idempotency-Key`.

Las entregas nuevas siguen el doble acuse: el instalador confirma recepción
y un encargado confirma la entrega. El consumo exige una orden de trabajo y
guarda la ubicación cuando el navegador la autoriza. El encargado aprueba
devoluciones y define si el material está bueno, dañado o incompleto. La
conciliación registra el conteo físico y crea un movimiento de ajuste auditado.

## Acuse, devolución y conciliación

Las entregas nuevas pasan por in_transit (acuse del instalador),
pending_confirmation (confirmación del almacén), open (material operativo)
y closed. Una devolución queda pending; el almacén debe aprobarla como
buena, dañada o incompleta. Solo las aprobadas como buenas vuelven a la
existencia disponible. El consumo requiere folio de orden de trabajo y guarda
coordenadas cuando el navegador las autoriza.

La conciliación compara el sistema con el conteo físico capturado por el
encargado y escribe un movimiento de ajuste con motivo. Los artículos
serializados no admiten ajuste por cantidad: deben corregirse registrando o
revisando cada número de serie.

El archivo adjunto de foto y la firma manuscrita todavía requieren configurar
un bucket de almacenamiento; las variables de Supabase Storage están vacías en
el entorno de esta computadora. Los acuses actuales quedan ligados a usuarios
autenticados y con hora del servidor.
