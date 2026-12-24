# Seguridad

## Controles implementados

- **Autenticación**: Firebase ID tokens verificados por la API con `verifyIdToken(token, true)`, incluyendo comprobación de revocación.
- **Permisos**: rol y estado se consultan en PostgreSQL en cada petición; control de roles global en los endpoints.
- **Vinculación de instaladores**: el correo de Google debe estar verificado y coincidir exactamente con un usuario invitado. La invitación debe seguir activa y sin usar; ya no hace falta compartir un código.
- **Sesiones**: usuarios desactivados quedan bloqueados por el guard del backend y la API intenta revocar sus tokens de Firebase.
- **Entradas**: Helmet, CORS por lista explícita, limitación de solicitudes y validación global de DTOs.
- **Evidencia**: la API acepta JPEG/PNG/WebP, valida firma y tamaño máximo de 10 MB, guarda en Storage y firma enlaces de consulta por 5 minutos.
- **Integridad**: entregas, consumos, devoluciones y ajustes usan transacciones; las operaciones importantes aceptan claves de idempotencia.
- **Secretos**: claves de Firebase Admin, Supabase y PostgreSQL permanecen en servicios backend. La configuración `VITE_*` es pública por diseño.

## Límites actuales que requieren decisión o verificación

- No hay cola de operaciones offline. La persona necesita conexión para registrar una entrega, consumo o devolución.
- No hay GPS obligatorio, huella SHA-256 almacenada ni identificador de dispositivo para la evidencia. Los campos de ubicación son datos declarados por el cliente y no constituyen una comprobación antifraude.
- En el repositorio no hay migraciones que habiliten RLS o creen políticas de Supabase. El acceso está protegido por la API; revisar en el proyecto Supabase la configuración real de RLS y que el rol SQL de la API no tenga más privilegios de los necesarios.
- La API no tiene permisos SQL especiales definidos aquí para impedir UPDATE/DELETE de `audit_logs`. El historial de movimientos se mantiene por diseño de aplicación; para una garantía a nivel de base hay que configurar y verificar un rol restringido.
- La ruta `/health` verifica PostgreSQL, no el estado de Firebase ni de Supabase Storage.
- No se ha confirmado aquí un respaldo de producción ni se ha ejecutado una restauración de prueba.

## GitHub CodeQL

El repositorio es privado y GitHub informó que Code Security/code scanning no está habilitado. Por tanto, el workflow no pudo publicar resultados. Mantener los checks locales y CI verdes no sustituye CodeQL. Para activar el análisis en este repositorio se necesita habilitar GitHub Code Security según el plan disponible para la cuenta; no se debe hacer público el repositorio solo para evitar el error.

## Bootstrap del primer administrador

- No existe endpoint HTTP que otorgue el rol `administrator`.
- El script `apps/api/scripts/bootstrap-admin.ts` exige un token de un solo uso, serializa ejecuciones concurrentes y comprueba que no exista otro administrador activo.
- El token de bootstrap debe retirarse del entorno después de usarse.

## Verificación previa al uso amplio

- Confirmar acceso real a Supabase, respaldos y procedimiento de restauración.
- Probar alta, entrega, acuse con foto, consumo, devolución y revisión desde Android.
- Confirmar que los dominios de producción están en CORS y Firebase Auth.
- Verificar privilegios SQL, bucket privado y políticas de lectura de evidencia en el proyecto desplegado.
- Configurar avisos para caídas de API, DB o almacenamiento.

Consulta `docs/architecture.md` y `docs/database.md` para el resto de la configuración.
