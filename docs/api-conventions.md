# Convenciones de API

- REST, JSON, con `@nestjs/swagger` para documentación (se activa en Fase 1).
- Prefijo global de versión `/v1`.
- Autenticación: header `Authorization: Bearer <id_token>` (Firebase).
- Errores: envelope consistente `{ statusCode, message, error, path }`.
- Validación con `class-validator` + `ValidationPipe` global
  (`whitelist`, `transform`, `forbidNonWhitelisted`).
- Idempotencia: header `Idempotency-Key` para POST/PUT que crean movimientos.
- Roles: decorador `@Roles(...)` + guard global; permisos verificados en
  servidor (ver `docs/security.md`).
- Convenciones: snake_case en BD (columnas), camelCase en JSON/API.
