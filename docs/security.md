# Seguridad

## Principios

- **Mínimo privilegio**: roles en servidor; RLS en Supabase como segunda capa.
- **Sin secretos en el cliente ni en git**: claves de servicio solo en la API;
  el navegador recibe únicamente config público (`VITE_*`).
- **Auditoría indeleble**: movimientos y auditoría append-only.
- **Evidencia**: fotos con hash SHA-256 + GPS + timestamp + deviceId.
- **Antifraude**: doble acuse, detección de series duplicadas, geofence
  opcional, control de dispositivo, validación de GPS (no confiar solo en el
  dispositivo).

## Autenticación y RBAC (Fase 1)

- Firebase Auth (Google + email/password). El backend verifica el ID token con
  `verifyIdToken(token, true)` (checkRevoked) en cada petición protegida.
- El rol y el estado SIEMPRE se leen de PostgreSQL; nunca del token ni del
  cliente. `FirebaseAuthGuard` (token) + `RolesGuard` (`@Roles`) globales.
- La ruta `POST /v1/auth/link` es `@Public` (los invitados aún no tienen
  `firebaseUid`), pero el controlador verifica explícitamente token, revocación,
  `email_verified`, y la invitación (hash, expiración, uso y coincidencia exacta
  de correo). No se confía en datos del cliente.
- Un usuario desactivado queda bloqueado de inmediato (su estado se re-consulta
  en cada request) y además se llama `revokeRefreshTokens(uid)`.

## Bootstrap del primer administrador

- No existe endpoint HTTP que otorgue `administrator`.
- `scripts/bootstrap-admin.ts` es un script de un solo uso: exige
  `BOOTSTRAP_ADMIN_TOKEN`, serializa ejecuciones concurrentes con
  `pg_advisory_xact_lock` y re-verifica que no exista un administrador activo
  dentro de la sección crítica. Tras ejecutarlo, el token debe eliminarse.

## Vinculación de identidad (anti-apropiación de cuentas)

- Nunca se enlaza una cuenta Firebase a un usuario solo por coincidencia de
  correo. Se exige correo verificado + una invitación válida (token de un solo
  uso, hasheado en BD) que coincida exactamente con el correo del token.
- Si el `firebaseUid` ya está vinculado a otra cuenta, se rechaza (409).

## Protección de `audit_logs` a nivel PostgreSQL

Además de no exponer endpoints de modificación/borrado, en el aprovisionamiento
de la base (Supabase), el usuario de aplicación debe tener únicamente INSERT y
SELECT sobre `audit_logs` — nunca UPDATE ni DELETE. Con un rol separado:

```sql
-- rol de aplicación (sin UPDATE/DELETE sobre audit_logs)
GRANT SELECT, INSERT ON audit_logs TO app_user;
REVOKE UPDATE, DELETE ON audit_logs FROM app_user;
```

Si se usa RLS, las políticas deben permitir INSERT por el rol de aplicación y
SELECT para administradores, pero no UPDATE/DELETE para nadie. `AuditService`
solo expone `record()` (create); no hay ruta de escritura de update/delete.

## Último administrador (concurrencia segura)

Cambiar el rol/estado de un administrador se ejecuta en una transacción que
adquiere `pg_advisory_xact_lock` y re-cuenta los administradores activos dentro
de la misma sección crítica, de modo que dos peticiones concurrentes no pueden
dejar el sistema sin administrador.

## Checklist (auditar antes de cada fase)

- [ ] `.env*` ignorados; `.env.example` sin valores reales.
- [ ] dependencias fijadas (`save-exact`) y lockfile versionado.
- [ ] helmet + CORS con orígenes explícitos (no `*`).
- [ ] `ValidationPipe` global con `forbidNonWhitelisted`.
- [ ] Firebase Admin SDK solo en backend.
- [ ] CodeQL y Dependabot activos.
- [ ] sin logs de secretos ni PII.
- [ ] verificación de permisos en backend en cada endpoint.
