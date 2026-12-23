import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { apiRequest } from '../../lib/api';

type ReturnRow = { quantity: string; status: string };
type Line = {
  id: string;
  quantity: string;
  consumed: string;
  returned: string;
  product: { sku: string; name: string };
  serialNumber?: { serial: string } | null;
  returns: ReturnRow[];
};
type Assignment = { id: string; status: string; warehouse: { name: string }; lines: Line[] };

function coordinates(): Promise<{ latitude?: number; longitude?: number }> {
  if (!navigator.geolocation) return Promise.resolve({});
  return new Promise((resolve) =>
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      () => resolve({}),
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 30_000 },
    ),
  );
}

export function InstallerDashboard() {
  const { user, token } = useAuth();
  const qc = useQueryClient();
  const [workOrder, setWorkOrder] = useState('');
  const query = useQuery({
    queryKey: ['assignments'],
    queryFn: () => apiRequest<Assignment[]>('/v1/assignments', token!),
    enabled: Boolean(token),
  });
  const action = useMutation({
    mutationFn: async (value: { id: string; kind: 'consume' | 'return'; quantity: number }) => {
      const location = await coordinates();
      return apiRequest('/v1/assignments/lines/' + value.id + '/' + value.kind, token!, {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({
          quantity: value.quantity,
          ...(value.kind === 'consume' ? { workOrder: workOrder.trim() } : {}),
          ...location,
        }),
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['assignments'] });
      void qc.invalidateQueries({ queryKey: ['returns'] });
    },
  });
  const acknowledge = useMutation({
    mutationFn: (id: string) =>
      apiRequest('/v1/assignments/' + id + '/acknowledge', token!, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assignments'] }),
  });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Mis materiales</h1>
        <p className="mt-1 text-slate-400">Sesión de {user!.email}</p>
      </div>
      {query.isPending && <p className="text-slate-400">Cargando asignaciones…</p>}
      {(query.error || action.error || acknowledge.error) && (
        <p role="alert" className="text-rose-300">
          {(query.error || action.error || acknowledge.error)?.message}
        </p>
      )}
      {!query.isPending && !query.data?.length && (
        <p className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-slate-400">
          Aún no tienes materiales asignados.
        </p>
      )}
      {(query.data || []).map((assignment) => (
        <section
          key={assignment.id}
          className="rounded-xl border border-slate-800 bg-slate-900 p-4"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-white">{assignment.warehouse.name}</h2>
            <span className="text-sm text-slate-400">
              {assignment.status === 'in_transit'
                ? 'Esperando tu acuse'
                : assignment.status === 'pending_confirmation'
                  ? 'Acusada · espera confirmación del almacén'
                  : assignment.status === 'open'
                    ? 'Confirmada'
                    : 'Cerrada'}
            </span>
            {assignment.status === 'in_transit' && (
              <button
                disabled={acknowledge.isPending}
                onClick={() => acknowledge.mutate(assignment.id)}
                className="rounded-lg bg-sky-700 px-3 py-2 text-sm text-white"
              >
                Confirmar recepción
              </button>
            )}
          </div>
          {assignment.status === 'open' && (
            <label className="block max-w-sm space-y-1 pb-3 text-sm text-slate-300">
              Orden de trabajo para consumos
              <input
                value={workOrder}
                onChange={(event) => setWorkOrder(event.target.value)}
                placeholder="OT-12345"
                className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white"
              />
            </label>
          )}
          {assignment.lines.map((line) => {
            const pending = line.returns
              .filter((item) => item.status === 'pending')
              .reduce((sum, item) => sum + Number(item.quantity), 0);
            const remaining =
              Number(line.quantity) - Number(line.consumed) - Number(line.returned) - pending;
            return (
              <div
                key={line.id}
                className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 py-3"
              >
                <div>
                  <p className="text-white">
                    {line.product.name} <span className="text-slate-400">({line.product.sku})</span>
                  </p>
                  <p className="text-sm text-slate-400">
                    {line.serialNumber ? 'Serie ' + line.serialNumber.serial + ' · ' : ''}Asignado{' '}
                    {line.quantity} · Consumido {line.consumed} · Devuelto {line.returned}
                    {pending > 0 ? ' · Devolución en revisión ' + pending : ''}
                  </p>
                </div>
                {remaining > 0 && assignment.status === 'open' && (
                  <div className="flex gap-2">
                    <button
                      disabled={action.isPending || !workOrder.trim()}
                      onClick={() =>
                        action.mutate({ id: line.id, kind: 'consume', quantity: remaining })
                      }
                      className="rounded-lg bg-sky-700 px-3 py-2 text-sm text-white"
                    >
                      Registrar consumo
                    </button>
                    <button
                      disabled={action.isPending || pending > 0}
                      onClick={() =>
                        action.mutate({ id: line.id, kind: 'return', quantity: remaining })
                      }
                      className="rounded-lg bg-slate-700 px-3 py-2 text-sm text-white"
                    >
                      Solicitar devolución
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
