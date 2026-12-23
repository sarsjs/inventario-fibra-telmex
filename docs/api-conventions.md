# Convenciones de API

- REST con JSON y prefijo de versión `/v1`.
- Autenticación: `Authorization: Bearer <id_token>` de Firebase.
- Errores con formato `{ statusCode, message, error, path }`.
- Validación con `class-validator` y `ValidationPipe` global (`whitelist`, `transform`, `forbidNonWhitelisted`).
- Las escrituras que pueden repetirse usan claves de idempotencia recibidas por sus DTOs; revisa el DTO y endpoint antes de asumir un encabezado HTTP.
- Roles mediante `@Roles(...)` y guardas globales; los permisos se verifican en servidor.
- Columnas snake_case en PostgreSQL y propiedades camelCase en Prisma/JSON.
- CORS se limita a los orígenes enumerados en `CORS_ORIGINS`.
