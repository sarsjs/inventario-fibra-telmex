import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { apiRequest } from '../../lib/api';

type EvidenceRow = { id: string; evidencePath?: string | null };
type ReturnRow = EvidenceRow & { quantity: string; status: string };
type ConsumptionRow = EvidenceRow;
type Line = {
  id: string;
  quantity: string;
  consumed: string;
  returned: string;
  product: { sku: string; name: string };
  serialNumber?: { serial: string } | null;
  returns: ReturnRow[];
  consumptions: ConsumptionRow[];
};
type Assignment = {
  id: string;
  status: string;
  evidencePath?: string | null;
  warehouse: { name: string };
  lines: Line[];
};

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

async function evidencePayload(file: File | null) {
  if (!file) throw new Error('Adjunta una foto de evidencia antes de confirmar.');
  if (file.size > 10 * 1024 * 1024) throw new Error('La foto debe medir 10 MB o menos.');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Usa una imagen JPG, PNG o WebP.');
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer la foto.'));
    reader.readAsDataURL(file);
  });
  return { evidenceBase64: dataUrl.split(',')[1], evidenceMimeType: file.type };
}

function EvidenceButton({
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
        className="text-xs text-sky-300 underline"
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

export function InstallerDashboard() {
  const { user, token } = useAuth();
  const qc = useQueryClient();
  const [workOrder, setWorkOrder] = useState('');
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const query = useQuery({
    queryKey: ['assignments'],
    queryFn: () => apiRequest<Assignment[]>('/v1/assignments', token!),
    enabled: Boolean(token),
  });
  const action = useMutation({
    mutationFn: async (value: { id: string; kind: 'consume' | 'return'; quantity: number }) => {
      const [location, evidence] = await Promise.all([
        coordinates(),
        evidencePayload(evidenceFile),
      ]);
      return apiRequest('/v1/assignments/lines/' + value.id + '/' + value.kind, token!, {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({
          quantity: value.quantity,
          ...(value.kind === 'consume' ? { workOrder: workOrder.trim() } : {}),
          ...location,
          ...evidence,
        }),
      });
    },
    onSuccess: () => {
      setEvidenceFile(null);
      void qc.invalidateQueries({ queryKey: ['assignments'] });
      void qc.invalidateQueries({ queryKey: ['returns'] });
    },
  });
  const acknowledge = useMutation({
    mutationFn: async (id: string) =>
      apiRequest('/v1/assignments/' + id + '/acknowledge', token!, {
        method: 'POST',
        body: JSON.stringify(await evidencePayload(evidenceFile)),
      }),
    onSuccess: () => {
      setEvidenceFile(null);
      void qc.invalidateQueries({ queryKey: ['assignments'] });
    },
  });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Mis materiales</h1>
        <p className="mt-1 text-slate-400">Sesión de {user!.email}</p>
      </div>
      {query.data?.some(
        (assignment) => assignment.status === 'in_transit' || assignment.status === 'open',
      ) && (
        <label className="block max-w-lg space-y-1 text-sm text-slate-300">
          Foto de evidencia (JPG, PNG o WebP; máximo 10 MB)
          <input
            key={evidenceFile?.name ?? 'empty'}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            onChange={(event) => setEvidenceFile(event.target.files?.[0] ?? null)}
            className="block w-full rounded-lg border border-slate-700 bg-slate-900 p-2 text-white"
          />
        </label>
      )}
      {(query.isPending || action.isPending || acknowledge.isPending) && (
        <p className="text-slate-400">
          {query.isPending ? 'Cargando asignaciones…' : 'Guardando operación…'}
        </p>
      )}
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
            <div className="flex items-center gap-3">
              {assignment.evidencePath && token && (
                <EvidenceButton kind="assignment" id={assignment.id} token={token} />
              )}
              {assignment.status === 'in_transit' && (
                <button
                  disabled={acknowledge.isPending || !evidenceFile}
                  onClick={() => acknowledge.mutate(assignment.id)}
                  className="rounded-lg bg-sky-700 px-3 py-2 text-sm text-white disabled:opacity-50"
                >
                  Confirmar recepción con foto
                </button>
              )}
            </div>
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
                  <div className="flex gap-3 pt-1">
                    {line.consumptions
                      .filter((item) => item.evidencePath)
                      .map((item) => (
                        <EvidenceButton
                          key={item.id}
                          kind="consumption"
                          id={item.id}
                          token={token!}
                        />
                      ))}
                    {line.returns
                      .filter((item) => item.evidencePath)
                      .map((item) => (
                        <EvidenceButton key={item.id} kind="return" id={item.id} token={token!} />
                      ))}
                  </div>
                </div>
                {remaining > 0 && assignment.status === 'open' && (
                  <div className="flex gap-2">
                    <button
                      disabled={action.isPending || !workOrder.trim() || !evidenceFile}
                      onClick={() =>
                        action.mutate({ id: line.id, kind: 'consume', quantity: remaining })
                      }
                      className="rounded-lg bg-sky-700 px-3 py-2 text-sm text-white disabled:opacity-50"
                    >
                      Registrar consumo con foto
                    </button>
                    <button
                      disabled={action.isPending || pending > 0 || !evidenceFile}
                      onClick={() =>
                        action.mutate({ id: line.id, kind: 'return', quantity: remaining })
                      }
                      className="rounded-lg bg-slate-700 px-3 py-2 text-sm text-white disabled:opacity-50"
                    >
                      Solicitar devolución con foto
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
