# Inventario Fibra Telmex

Sistema para administrar materiales de telecomunicaciones: catálogo, almacenes, existencias, entregas a instaladores, consumos, devoluciones, trazabilidad y evidencia fotográfica privada.

## Stack

- **web** — React 19 + TypeScript + Vite 8 + Tailwind CSS 4 (PWA), desplegada en Vercel.
- **api** — NestJS 12 + TypeScript + Node 22, desplegada en Railway.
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
- Entregas, consumos y devoluciones usan transacciones y claves de idempotencia desde el cliente.
- Los permisos se verifican en el backend.
- Ningún secreto de Firebase, Supabase o PostgreSQL debe llegar al navegador ni a GitHub.
- La evidencia se guarda en Storage y la API emite enlaces firmados temporales.
- La autenticación automática de instaladores requiere correo de Google verificado y una invitación activa para ese mismo correo.

## Estado de producción

La web y la API están desplegadas. En la última revisión, `/login` y `/health` respondieron correctamente; `/health` comprueba la conexión con la base de datos. CI valida lint, tipos, formato, build y pruebas automatizadas.

Antes de ampliar el uso al equipo completo, falta completar una prueba en un Android real y confirmar en Supabase un respaldo reciente y una restauración de prueba. La cola de escrituras offline, los reportes avanzados y las alertas operativas no están implementados. La protección RLS de Supabase y los permisos SQL de la cuenta de aplicación deben confirmarse en la configuración real del proyecto; no están definidos en las migraciones del repositorio.

El repositorio es privado. CodeQL no puede publicar resultados mientras GitHub Code Security no esté habilitado para este repositorio; la ejecución de CodeQL aparece fallida por esa limitación. No se debe interpretar como una aprobación de seguridad. Ver `docs/security.md`.

Consulta `docs/architecture.md`, `docs/database.md` y `docs/security.md` para más detalles.
