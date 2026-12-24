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

const STATUS_LABEL: Record<string, string> = {
  in_transit: 'En tránsito',
  pending_confirmation: 'Pendiente de confirmación',
  open: 'Asignado',
  closed: 'Cerrado',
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
  const [quantities, setQuantities] = useState<Record<string, string>>({});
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
      setQuantities({});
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
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-300">
          Material asignado
        </p>
        <h1 className="mt-2 text-2xl font-bold text-white">Mi material</h1>
        <p className="mt-1 text-sm text-slate-400">
          Hola, {user?.email.split('@')[0]} · revisa saldo, consumo y devoluciones.
        </p>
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
            const assigned = Number(line.quantity);
            const remaining = Math.max(
              0,
              assigned - Number(line.consumed) - Number(line.returned) - pending,
            );
            const reportableRemaining = line.serialNumber ? Math.floor(remaining) : remaining;
            const quantityValue = quantities[line.id] ?? String(reportableRemaining);
            const reportQuantity = Number(quantityValue);
            const validQuantity =
              Number.isFinite(reportQuantity) &&
              reportQuantity > 0 &&
              reportQuantity <= reportableRemaining &&
              (!line.serialNumber || reportQuantity === 1);
            const remainingPercent = assigned > 0 ? Math.round((remaining / assigned) * 100) : 0;
            return (
              <article
                key={line.id}
                className="mt-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-semibold text-sky-300">
                      {line.serialNumber?.serial ?? line.product.sku}
                    </p>
                    <h3 className="mt-1 font-semibold text-white">{line.product.name}</h3>
                    {line.serialNumber && (
                      <p className="mt-1 text-xs text-slate-400">Equipo serializado individual</p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full bg-sky-950 px-3 py-1 text-xs font-semibold text-sky-300">
                    {assignment.status === 'open'
                      ? 'Asignado'
                      : (STATUS_LABEL[assignment.status] ?? assignment.status)}
                  </span>
                </div>

                {!line.serialNumber && (
                  <div className="mt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="text-slate-400">Metros disponibles</span>
                      <span
                        className={
                          remainingPercent < 20
                            ? 'font-mono font-semibold text-rose-300'
                            : 'font-mono font-semibold text-emerald-300'
                        }
                      >
                        {remaining} m / {assigned} m ({remainingPercent}%)
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={
                          remainingPercent < 20
                            ? 'h-full rounded-full bg-rose-500'
                            : 'h-full rounded-full bg-emerald-400'
                        }
                        style={{ width: remainingPercent + '%' }}
                      />
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-400">
                  <span>Asignado {line.quantity}</span>
                  <span>·</span>
                  <span>Consumido {line.consumed}</span>
                  <span>·</span>
                  <span>Devuelto {line.returned}</span>
                  {pending > 0 && <span>· Devolución en revisión {pending}</span>}
                </div>
                <div className="mt-3 flex flex-wrap gap-3">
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

                {remaining > 0 && assignment.status === 'open' && (
                  <div className="mt-4 space-y-3 border-t border-slate-800 pt-4">
                    <label className="block max-w-xs space-y-1 text-sm text-slate-300">
                      {line.serialNumber ? 'Unidades a reportar' : 'Metros a reportar'}
                      <input
                        type="number"
                        min={line.serialNumber ? 1 : 0.001}
                        max={reportableRemaining}
                        step={line.serialNumber ? 1 : 'any'}
                        value={quantityValue}
                        onChange={(event) =>
                          setQuantities({ ...quantities, [line.id]: event.target.value })
                        }
                        className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 font-mono text-white"
                      />
                    </label>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <button
                        disabled={
                          action.isPending || !validQuantity || !workOrder.trim() || !evidenceFile
                        }
                        onClick={() =>
                          action.mutate({ id: line.id, kind: 'consume', quantity: reportQuantity })
                        }
                        className="min-h-12 rounded-xl bg-sky-500 px-3 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-40"
                      >
                        Registrar consumo
                      </button>
                      <button
                        disabled={
                          action.isPending || !validQuantity || pending > 0 || !evidenceFile
                        }
                        onClick={() =>
                          action.mutate({ id: line.id, kind: 'return', quantity: reportQuantity })
                        }
                        className="min-h-12 rounded-xl bg-slate-800 px-3 py-2.5 text-sm font-semibold text-slate-100 disabled:opacity-40"
                      >
                        Solicitar devolución
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      ))}
    </div>
  );
}
