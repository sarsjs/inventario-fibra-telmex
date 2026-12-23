# Inventario Fibra Telmex

Sistema profesional para administrar materiales de telecomunicaciones:
control de almacén, entradas, salidas, entregas a instaladores, consumo en
campo, devoluciones, trazabilidad por serie/lote y evidencia antifraude.

## Stack

- **web** — React 19 + TypeScript + Vite 8 + Tailwind CSS 4 (PWA).
- **api** — NestJS 12 + TypeScript + Node 22.
- **datos** — PostgreSQL administrado por Supabase, vía Prisma 7 (driver adapter).
- **auth** — Firebase Auth (Google + email/password).
- **archivos** — Supabase Storage (evidencia fotográfica, URLs firmadas).
- **monorepo** — pnpm workspaces.

## Estructura

```
apps/web          frontend PWA (ui en español)
apps/api          backend NestJS + Prisma
packages/shared   tipos y contratos compartidos (enums, DTOs)
docs/             documentación técnica
infra/            docker-compose opcional (Postgres local)
.github/          CI, CodeQL, Dependabot
```

## Requisitos

- Node >= 22.22.0
- pnpm >= 12 (se declara `packageManager: pnpm@12.15.0`)

## Primeros pasos

```bash
pnpm install        # instala el workspace y prepara los hooks git
pnpm dev            # levanta web + api en paralelo
pnpm lint           # ESLint
pnpm typecheck      # TypeScript (3 proyectos)
pnpm format:check   # Prettier
pnpm build          # compila web y api
pnpm test           # Vitest
pnpm db:validate    # valida el schema de Prisma
pnpm db:generate    # genera el cliente Prisma
```

## Variables de entorno

Solo se versionan los archivos `.env.example`. Los valores reales se proveen
fuera del repositorio (localmente en `.env`/`.env.local`, o como secretos de
CI/platform). Ver `docs/security.md`.

## Reglas de integridad (no negociables)

- Los movimientos de inventario jamás se eliminan físicamente; se corrigen con
  movimientos compensatorios.
- Entregas y devoluciones operan en transacciones atómicas.
- Idempotencia en toda escritura para evitar duplicados.
- Los permisos se verifican en el backend, no solo en el frontend.
- Ningún secreto (clave de servicio Firebase/Supabase, DATABASE_URL) puede
  alcanzar el navegador ni el repositorio.

## Fases

Fase 0 (este repo) · Fase 1 auth/RBAC · Fase 2 catálogo/inventario ·
Fase 3 entregas · Fase 4 consumos/devoluciones · Fase 5 antifraude ·
Fase 6 reportes · Fase 7 pruebas y producción.

Ver `docs/architecture.md` para el diseño completo.
