# Arquitectura

## Capas

```
[ PWA React / Vercel ] --HTTPS/REST--> [ API NestJS / Railway ] --> [ PostgreSQL / Supabase vía Prisma 7 ]
      |                                         |
      |-- Firebase Auth -----------------------+ (verifica el ID token)
      |
      +-- Supabase Storage <-- URL firmada emitida por la API
```

La API es la puerta de acceso a PostgreSQL y Storage. El frontend no recibe claves de servicio ni acceso directo a PostgreSQL.

## Decisiones clave

- **Monorepo pnpm**: tipos compartidos en `packages/shared`.
- **Prisma 7 con driver adapter** (`@prisma/adapter-pg` + `pg`): conexión mediante adaptador PostgreSQL.
- **RBAC en servidor**: los roles viven en la base; cada endpoint valida token y rol.
- **Auditoría**: movimientos y registros de auditoría se conservan; las correcciones se hacen mediante operaciones compensatorias.
- **Evidencia privada**: la API valida formato/tamaño, guarda fotos en Storage y entrega enlaces firmados de cinco minutos.
- **Invitación simple**: el usuario invitado entra con Google; la cuenta se vincula automáticamente si el correo verificado coincide con la invitación activa.

## Estado de capacidades

Implementado: autenticación, usuarios y roles, catálogo, almacenes, existencias, movimientos, asignaciones, acuses, consumos, devoluciones y consulta autorizada de evidencias. Los despliegues de web y API están activos.

Pendiente: cola de escrituras offline, reportes avanzados, validación antifraude de GPS y dispositivo, alertas operativas y una prueba de aceptación desde Android. La ruta de salud comprueba API y PostgreSQL; no comprueba Firebase ni Supabase Storage. Revisar `docs/security.md` y `docs/database.md` antes de ampliar el uso.
