# Inventario Fibra Telmex

Sistema para administrar materiales de telecomunicaciones: catálogo, almacenes, existencias, entregas a instaladores, consumos, devoluciones, trazabilidad y evidencia fotográfica privada.

## Stack

- **web** — React 19 + TypeScript + Vite 8 + Tailwind CSS 4 (PWA).
- **api** — NestJS 12 + TypeScript + Node 22.
- **datos** — PostgreSQL administrado por Supabase, vía Prisma 7 (driver adapter).
- **auth** — Firebase Auth (Google + email/password).
- **archivos** — Supabase Storage con enlaces firmados.
- **monorepo** — pnpm workspaces.

## Estructura

```
apps/web          frontend PWA (UI en español)
apps/api          backend NestJS + Prisma
packages/shared   tipos y contratos compartidos
apps/api/prisma   esquema y migraciones de PostgreSQL
docs/             documentación técnica
infra/            Docker Compose opcional (PostgreSQL local)
.github/          CI, CodeQL y Dependabot
```

## Requisitos

- Node >= 22.22.0
- pnpm >= 12 (se declara `packageManager: pnpm@12.15.0`)

## Primeros pasos

```bash
pnpm install
pnpm dev
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
pnpm test
pnpm db:validate
pnpm db:generate
```

## Variables de entorno

Solo se versionan los archivos `.env.example`. Los valores reales se proveen fuera del repositorio (localmente en `.env`/`.env.local`, o como secretos de CI/plataforma). Ver `docs/security.md`.

## Integridad y seguridad

- Los movimientos se conservan; las correcciones se registran mediante operaciones compensatorias.
- Entregas, consumos y devoluciones mantienen claves de idempotencia y usan transacciones.
- Los permisos se verifican en el backend.
- Ningún secreto de Firebase, Supabase o PostgreSQL debe llegar al navegador ni a GitHub.
- La evidencia se almacena en un bucket privado y se consulta mediante enlaces firmados temporales.

## Estado actual y pendientes

El repositorio incluye autenticación y roles, catálogo, usuarios, existencias, movimientos, entregas, consumos, devoluciones y evidencia privada. Los flujos de API tienen pruebas automatizadas, y la integración de Storage se probó contra el proyecto configurado.

Para ponerlo en producción aún hay que desplegar y configurar la web y API en sus dominios, registrar esos orígenes en `CORS_ORIGINS`, verificar que exista un administrador activo en la base y probar la experiencia completa desde un dispositivo Android. Reportes avanzados, sincronización de escrituras offline, GPS/device attestation y alertas operativas tampoco forman parte de lo implementado actualmente.

Consulta `docs/architecture.md`, `docs/database.md` y `docs/security.md` antes de preparar un despliegue.
