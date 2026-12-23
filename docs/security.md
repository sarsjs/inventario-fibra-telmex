# Seguridad

## Principios

- **Mínimo privilegio**: roles en servidor; RLS en Supabase como segunda capa.
- **Sin secretos en el cliente ni en git**: claves de servicio solo en la API;
  el navegador recibe únicamente config público (`VITE_*`).
- **Auditoría indeleble**: movimientos y auditoría append-only.
- **Evidencia**: fotos con hash SHA-256 + GPS + timestamp + deviceId.
- **Antifraude**: doble acuse, detección de series duplicadas, geofence
  opcional, control de dispositivo, validación de GPS (no confiar solo en el
  dispositivo).

## Checklist (auditar antes de cada fase)

- [ ] `.env*` ignorados; `.env.example` sin valores reales.
- [ ] dependencias fijadas (`save-exact`) y lockfile versionado.
- [ ] helmet + CORS con orígenes explícitos (no `*`).
- [ ] `ValidationPipe` global con `forbidNonWhitelisted`.
- [ ] Firebase Admin SDK solo en backend.
- [ ] CodeQL y Dependabot activos.
- [ ] sin logs de secretos ni PII.
- [ ] verificación de permisos en backend en cada endpoint.
