import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    // Fase 0: no credentials yet, so url is undefined and generate/validate
    // still work (url is only required for migrate/introspect). In Fase 2,
    // switch to `env('DATABASE_URL')` (imported from 'prisma/config') so the
    // CLI also loads .env automatically for migrations.
    url: process.env.DATABASE_URL,
  },
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
});
