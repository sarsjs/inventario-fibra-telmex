# Arquitectura

## Capas

```
[ PWA React ] --HTTPS/REST--> [ API NestJS ] --> [ PostgreSQL (Supabase) vía Prisma 7 ]
      |                             |
      |-- Firebase Auth -----------+   (verifica el ID token en cada petición)
      |
      +-- Supabase Storage <-- URL firmada emitida por la API
```

La API es la puerta de acceso a PostgreSQL y Supabase Storage. El frontend no recibe claves de servicio ni acceso directo a PostgreSQL.

## Decisiones clave

- **Monorepo pnpm**: tipos compartidos en `packages/shared`.
- **Prisma 7 con driver adapter** (`@prisma/adapter-pg` + `pg`): conexión mediante adaptador PostgreSQL.
- **RBAC en servidor**: los roles viven en la base; cada endpoint valida token y rol.
- **Auditoría**: los movimientos y registros de auditoría se conservan; las correcciones se hacen con operaciones compensatorias.
- **Evidencia privada**: la API valida fotos, las guarda en un bucket privado y entrega enlaces firmados de corta duración.

## Autenticación

Firebase Auth autentica a la persona. El `firebaseUid` se vincula a un usuario de PostgreSQL y el backend verifica el ID token con Firebase Admin SDK. El navegador solo recibe la configuración pública `VITE_FIREBASE_*`; las credenciales de servicio solo existen en la API.

## Estado de capacidades

El frontend y API incluyen catálogo, usuarios, existencias, movimientos, asignaciones, acuses, consumos, devoluciones y consulta de evidencias. La cola de escrituras offline, reportes avanzados, GPS/device attestation y despliegue de producción requieren implementación o configuración adicional; no se consideran funciones disponibles solo por estar descritas en documentos anteriores.
