import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../auth/AuthContext';
import { apiRequest } from '../../lib/api';

type Delivery = {
  id: string;
  createdAt: string;
  status: string;
  evidencePath?: string | null;
  installer: { name: string; email: string };
  warehouse: { name: string };
  lines: {
    id: string;
    quantity: string;
    product: { sku: string; name: string };
    serialNumber?: { serial: string } | null;
    consumptions: {
      id: string;
      evidencePath?: string | null;
      latitude?: number | null;
      longitude?: number | null;
    }[];
    returns: { id: string; evidencePath?: string | null }[];
  }[];
};

const STATUS: Record<string, string> = {
  in_transit: 'En tránsito',
  pending_confirmation: 'Pendiente de confirmar',
  open: 'En uso',
  closed: 'Cerrada',
};

function EvidenceLink({
  kind,
  id,
  token,
}: {
  kind: 'assignment' | 'consumption' | 'return';
  id: string;
  token: string;
}) {
  const [error, setError] = useState('');
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        onClick={async () => {
          setError('');
          const popup = window.open('', '_blank');
          if (popup) popup.opener = null;
          try {
            const result = await apiRequest<{ url: string }>(
              '/v1/assignments/evidence/' + kind + '/' + id,
              token,
            );
            if (popup) popup.location.href = result.url;
            else window.location.href = result.url;
          } catch (reason) {
            popup?.close();
            setError(reason instanceof Error ? reason.message : 'No se pudo abrir la evidencia.');
          }
        }}
        className="text-xs font-semibold text-sky-300 underline underline-offset-2"
      >
        Ver foto
      </button>
      {error && (
        <span role="alert" className="text-xs text-rose-300">
          {error}
        </span>
      )}
    </span>
  );
}

export function DeliveriesPage() {
  const { token } = useAuth();
  const deliveries = useQuery({
    queryKey: ['admin-deliveries'],
    queryFn: () => apiRequest<Delivery[]>('/v1/assignments', token!),
    enabled: Boolean(token),
  });

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-white">Entregas y trazabilidad</h1>
        <p className="mt-1 text-sm text-slate-400">
          Consulta entregas, series, evidencia y ubicación registrada.
        </p>
      </header>

      {deliveries.isPending && (
        <p role="status" className="text-slate-400">
          Cargando entregas…
        </p>
      )}
      {deliveries.error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-900 bg-rose-950/40 p-4 text-rose-300"
        >
          {deliveries.error.message}
        </p>
      )}
      {!deliveries.isPending && !deliveries.error && !deliveries.data?.length && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
          <p className="font-semibold text-white">Todavía no hay entregas</p>
          <p className="mt-1 text-sm text-slate-400">
            Cuando almacén registre una, aparecerá aquí con sus materiales.
          </p>
          <Link
            to="/admin"
            className="mt-4 inline-flex rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950"
          >
            Volver al inicio
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {(deliveries.data ?? []).map((delivery) => {
          const location = delivery.lines
            .flatMap((line) => line.consumptions)
            .find((item) => item.latitude != null && item.longitude != null);
          const reference = delivery.id.slice(-8).toUpperCase();
          return (
            <article
              key={delivery.id}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-4 shadow-sm shadow-black/20"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-sm font-bold text-sky-300">ENT-{reference}</p>
                  <p className="mt-1 font-semibold text-white">{delivery.installer.name}</p>
                  <p className="text-sm text-slate-400">{delivery.warehouse.name}</p>
                </div>
                <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-200">
                  {STATUS[delivery.status] ?? delivery.status}
                </span>
              </div>
              <div className="mt-4 space-y-2 border-t border-slate-800 pt-3">
                {delivery.lines.map((line) => (
                  <div key={line.id} className="flex items-start justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-100">
                        {line.product.sku} · {line.product.name}
                      </p>
                      {line.serialNumber && (
                        <p className="text-xs text-slate-400">Serie {line.serialNumber.serial}</p>
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-slate-300">
                      {Number(line.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
                <div className="text-xs text-slate-400">
                  {location ? (
                    <span className="text-emerald-300">
                      Ubicación registrada · {Number(location.latitude).toFixed(4)},{' '}
                      {Number(location.longitude).toFixed(4)}
                    </span>
                  ) : (
                    'Sin ubicación de consumo registrada'
                  )}
                  <p className="mt-1">
                    Creada {new Date(delivery.createdAt).toLocaleString('es-MX')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  {delivery.evidencePath && token && (
                    <EvidenceLink kind="assignment" id={delivery.id} token={token} />
                  )}
                  {delivery.lines.flatMap((line) =>
                    line.consumptions
                      .filter((item) => item.evidencePath)
                      .map((item) => (
                        <EvidenceLink
                          key={item.id}
                          kind="consumption"
                          id={item.id}
                          token={token!}
                        />
                      )),
                  )}
                  {delivery.lines.flatMap((line) =>
                    line.returns
                      .filter((item) => item.evidencePath)
                      .map((item) => (
                        <EvidenceLink key={item.id} kind="return" id={item.id} token={token!} />
                      )),
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
