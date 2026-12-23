# Infra

Ambiente local opcional para PostgreSQL. **No es requisito** para Fase 0 (el
equipo mantiene recursos ligeros y el daemon de Docker puede requerir sudo).

En producción el PostgreSQL es administrado (Supabase); el docker-compose de
este directorio solo sirve para desarrollo local sin depender de la nube.

```bash
# solo si deseas un Postgres local (requiere Docker funcional)
docker compose -f infra/docker-compose.dev.yml up -d
```
