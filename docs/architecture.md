# Arquitectura

## Capas

```
[ PWA React ] --HTTPS/REST--> [ API NestJS ] --> [ PostgreSQL (Supabase) via Prisma 7 ]
      |                             |
      |-- Firebase Auth -----------+   (verifica el ID token en cada request)
      |
      +-- Supabase Storage <-- URL firmada emitida por la API
```

La API es la única puerta de acceso a la base de datos. El frontend jamás
habla directamente con PostgreSQL ni posee claves de servicio.

## Decisiones clave

- **Monorepo pnpm**: un solo repo, tipos compartidos en `packages/shared`.
  Evita desincronizar contratos entre web y api.
- **Prisma 7 con driver adapter** (`@prisma/adapter-pg` + `pg`): el generador
  `prisma-client` emite el cliente a `apps/api/src/generated/prisma` y se
  conecta vía adaptador, sin binario de motor.
- **RBAC en servidor**: roles (administrator, warehouse_manager, installer)
  viven en la base; cada endpoint valida rol + token. RLS en Supabase como
  defensa en profundidad.
- **Auditoría append-only**: movimientos y auditoría inmutables (sin UPDATE ni
  DELETE); correcciones vía movimientos compensatorios.

## Autenticación

Firebase Auth (Google + email/password). El `firebaseUid` se almacena en la
tabla `users`; el backend verifica el ID token con Firebase Admin SDK. El
navegador solo recibe el config público (`VITE_FIREBASE_*`); las credenciales
de servicio (`FIREBASE_*` del Admin SDK) solo existen en la API.

## Sincronización y offline

La PWA funciona en lectura offline (catálogo cacheado). Toda escritura es
offline-first hacia la API con reintentos y cola; los movimientos llevan
idempotencia (idempotency key) para no duplicarse.
