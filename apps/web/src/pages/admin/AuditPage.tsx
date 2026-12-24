import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthContext';
import { apiRequest } from '../../lib/api';

type AuditEntry = {
  id: string;
  actorEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  detail: unknown;
  createdAt: string;
};

export function AuditPage() {
  const { token } = useAuth();
  const audit = useQuery({
    queryKey: ['audit', 100],
    queryFn: () => apiRequest<AuditEntry[]>('/v1/audit?limit=100', token!),
    enabled: Boolean(token),
  });

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-white">Auditoría</h1>
        <p className="mt-1 text-sm text-slate-400">
          Actividad reciente registrada por la aplicación.
        </p>
      </header>
      {audit.isPending && (
        <p role="status" className="text-slate-400">
          Cargando actividad…
        </p>
      )}
      {audit.error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-900 bg-rose-950/40 p-4 text-rose-300"
        >
          {audit.error.message}
        </p>
      )}
      {!audit.isPending && !audit.error && !audit.data?.length && (
        <p className="rounded-2xl border border-slate-800 bg-slate-900 p-5 text-slate-400">
          Aún no hay actividad registrada.
        </p>
      )}
      <div className="space-y-2">
        {(audit.data ?? []).map((entry) => (
          <article key={entry.id} className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-white">
                  {entry.action.replaceAll('.', ' · ').replaceAll('_', ' ')}
                </p>
                <p className="mt-1 truncate text-sm text-slate-400">{entry.actorEmail}</p>
              </div>
              <time className="text-xs text-slate-500" dateTime={entry.createdAt}>
                {new Date(entry.createdAt).toLocaleString('es-MX')}
              </time>
            </div>
            <p className="mt-3 break-all text-xs text-slate-400">
              {entry.targetType} · {entry.targetId}
            </p>
            {entry.detail != null && (
              <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950/80 p-3 text-xs text-slate-400">
                {JSON.stringify(entry.detail, null, 2)}
              </pre>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
