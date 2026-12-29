import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { apiRequest } from '../../lib/api';

type Installer = { id: string; name: string; email: string };
type Warehouse = { id: string; name: string };
type Product = { id: string; sku: string; name: string; requiresSerial: boolean; active: boolean };
type Serial = { id: string; serial: string; status: string };
type Assignment = {
  id: string;
  status: string;
  evidencePath?: string | null;
  installer: Installer;
  warehouse: Warehouse;
  lines: {
    id: string;
    quantity: string;
    product: Product;
    serialNumber?: Serial | null;
    consumptions: { id: string; evidencePath?: string | null }[];
  }[];
};
type ReturnRequest = {
  id: string;
  evidencePath?: string | null;
  quantity: string;
  status: string;
  notes?: string | null;
  line: { product: Product; assignment: { installer: Installer; warehouse: Warehouse } };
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

export function WarehouseDashboard() {
  const { token } = useAuth();
  const qc = useQueryClient();
  const [installerId, setInstallerId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [serialIds, setSerialIds] = useState<string[]>([]);
  const [condition, setCondition] = useState<'good' | 'damaged' | 'incomplete'>('good');
  const installers = useQuery({
    queryKey: ['installers'],
    queryFn: () => apiRequest<Installer[]>('/v1/assignments/installers', token!),
    enabled: Boolean(token),
  });
  const warehouses = useQuery({
    queryKey: ['warehouses'],
    queryFn: () => apiRequest<Warehouse[]>('/v1/warehouses', token!),
    enabled: Boolean(token),
  });
  const products = useQuery({
    queryKey: ['products'],
    queryFn: () => apiRequest<{ data: Product[]; total: number }>('/v1/products', token!),
    enabled: Boolean(token),
  });
  const serials = useQuery({
    queryKey: ['serials', productId, warehouseId],
    queryFn: () =>
      apiRequest<Serial[]>(
        '/v1/stock/serials?productId=' + productId + '&warehouseId=' + warehouseId,
        token!,
      ),
    enabled: Boolean(token && productId && warehouseId),
  });
  const assignments = useQuery({
    queryKey: ['assignments'],
    queryFn: () => apiRequest<Assignment[]>('/v1/assignments', token!),
    enabled: Boolean(token),
  });
  const returns = useQuery({
    queryKey: ['returns'],
    queryFn: () => apiRequest<ReturnRequest[]>('/v1/returns', token!),
    enabled: Boolean(token),
  });
  const product = (products.data?.data || []).find((item) => item.id === productId);
  const issue = useMutation({
    mutationFn: () =>
      apiRequest('/v1/assignments', token!, {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({
          installerId,
          warehouseId,
          lines: product?.requiresSerial
            ? serialIds.map((serialNumberId) => ({ productId, quantity: 1, serialNumberId }))
            : [{ productId, quantity: Number(quantity) }],
        }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['assignments'] });
      void qc.invalidateQueries({ queryKey: ['stock'] });
      setQuantity('1');
      setSerialIds([]);
    },
  });
  const confirm = useMutation({
    mutationFn: (id: string) =>
      apiRequest('/v1/assignments/' + id + '/confirm', token!, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assignments'] }),
  });
  const review = useMutation({
    mutationFn: (value: { id: string; decision: 'approve' | 'reject' }) =>
      apiRequest('/v1/returns/' + value.id + '/' + value.decision, token!, {
        method: 'POST',
        body: JSON.stringify(value.decision === 'approve' ? { condition } : {}),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['returns'] });
      void qc.invalidateQueries({ queryKey: ['assignments'] });
      void qc.invalidateQueries({ queryKey: ['stock'] });
    },
  });
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-300">
          Operación de almacén
        </p>
        <h1 className="mt-2 text-2xl font-bold text-white">Entregas y devoluciones</h1>
        <p className="mt-1 text-sm text-slate-400">
          Asigna materiales, confirma recepciones y revisa devoluciones.
        </p>
      </header>
      <form
        className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 md:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          issue.mutate();
        }}
      >
        <label className="space-y-1 text-sm text-slate-300">
          Instalador
          <select
            required
            value={installerId}
            onChange={(event) => setInstallerId(event.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white"
          >
            <option value="">Selecciona instalador</option>
            {(installers.data || []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.email}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm text-slate-300">
          Almacén
          <select
            required
            value={warehouseId}
            onChange={(event) => {
              setWarehouseId(event.target.value);
              setSerialIds([]);
            }}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white"
          >
            <option value="">Selecciona almacén</option>
            {(warehouses.data || []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm text-slate-300">
          Producto
          <select
            required
            value={productId}
            onChange={(event) => {
              setProductId(event.target.value);
              setSerialIds([]);
            }}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white"
          >
            <option value="">Selecciona producto</option>
            {(products.data?.data || [])
              .filter((item) => item.active)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.sku} · {item.name}
                  {item.requiresSerial ? ' · requiere serie' : ''}
                </option>
              ))}
          </select>
        </label>
        {product?.requiresSerial ? (
          <fieldset className="space-y-2 rounded-xl border border-slate-700 bg-slate-950/60 p-3 text-sm text-slate-300 md:col-span-2">
            <legend className="px-1 font-semibold text-white">Entregar series exactas</legend>
            <p className="text-xs text-slate-500">
              Seleccionadas: {serialIds.length}. Cada serie se entrega como una unidad.
            </p>
            {!serials.isPending && !serials.data?.some((item) => item.status === 'available') && (
              <p className="rounded-lg bg-slate-900 p-3 text-slate-400">
                No hay series disponibles para este producto en el almacén seleccionado.
              </p>
            )}
            <div className="max-h-56 space-y-2 overflow-y-auto">
              {(serials.data || [])
                .filter((item) => item.status === 'available')
                .map((item) => (
                  <label
                    key={item.id}
                    className="flex min-h-11 items-center gap-3 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2"
                  >
                    <input
                      type="checkbox"
                      checked={serialIds.includes(item.id)}
                      onChange={(event) =>
                        setSerialIds((current) =>
                          event.target.checked
                            ? [...current, item.id]
                            : current.filter((id) => id !== item.id),
                        )
                      }
                      className="h-5 w-5 accent-sky-500"
                    />
                    <span className="font-mono text-sky-300">{item.serial}</span>
                  </label>
                ))}
            </div>
          </fieldset>
        ) : (
          <label className="space-y-1 text-sm text-slate-300">
            Cantidad
            <input
              required
              min="0.001"
              step="any"
              type="number"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white"
            />
          </label>
        )}
        <div className="md:col-span-2">
          <button
            disabled={issue.isPending || Boolean(product?.requiresSerial && serialIds.length === 0)}
            className="min-h-11 rounded-xl bg-sky-500 px-4 py-2 font-bold text-slate-950 disabled:opacity-40"
          >
            {issue.isPending ? 'Registrando…' : 'Emitir entrega'}
          </button>
        </div>
        {issue.error && (
          <p role="alert" className="md:col-span-2 text-rose-300">
            {issue.error.message}
          </p>
        )}
      </form>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-white">Entregas recientes</h2>
        {(assignments.data || []).map((item) => (
          <article
            key={item.id}
            className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-300"
          >
            <div className="flex flex-wrap justify-between gap-2">
              <strong className="text-white">{item.installer.name}</strong>
              <span>
                {item.warehouse.name} ·{' '}
                {item.status === 'in_transit'
                  ? 'En tránsito'
                  : item.status === 'pending_confirmation'
                    ? 'Acusada por instalador'
                    : item.status === 'open'
                      ? 'Confirmada'
                      : 'Cerrada'}
              </span>
            </div>
            {item.evidencePath && token && (
              <EvidenceLink kind="assignment" id={item.id} token={token} />
            )}
            {item.status === 'pending_confirmation' && (
              <button
                disabled={confirm.isPending}
                onClick={() => confirm.mutate(item.id)}
                className="mt-2 rounded-lg bg-sky-700 px-3 py-2 text-white"
              >
                Confirmar entrega
              </button>
            )}
            <ul className="mt-2">
              {item.lines.map((line) => (
                <li key={line.id}>
                  {line.product.sku} · {line.product.name} · {line.quantity}
                  {line.serialNumber ? ' · Serie ' + line.serialNumber.serial : ''}
                  {line.consumptions
                    .filter((entry) => entry.evidencePath)
                    .map((entry) => (
                      <span key={entry.id} className="ml-2">
                        <EvidenceLink kind="consumption" id={entry.id} token={token!} />
                      </span>
                    ))}
                </li>
              ))}
            </ul>
          </article>
        ))}
        {confirm.error && (
          <p role="alert" className="text-rose-300">
            {confirm.error.message}
          </p>
        )}
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-white">Devoluciones para revisar</h2>
        <label className="block max-w-xs space-y-1 text-sm text-slate-300">
          Condición al aprobar
          <select
            value={condition}
            onChange={(event) => setCondition(event.target.value as typeof condition)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white"
          >
            <option value="good">Buena · reingresar a stock</option>
            <option value="damaged">Dañada · no reingresar</option>
            <option value="incomplete">Incompleta · no reingresar</option>
          </select>
        </label>
        {(returns.data || [])
          .filter((item) => item.status === 'pending')
          .map((item) => (
            <article
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-300"
            >
              <span>
                {item.line.assignment.installer.name} · {item.line.assignment.warehouse.name} ·{' '}
                {item.quantity} de {item.line.product.name}
              </span>
              <div className="flex items-center gap-3">
                {item.evidencePath && token && (
                  <EvidenceLink kind="return" id={item.id} token={token} />
                )}
                <button
                  disabled={review.isPending}
                  onClick={() => review.mutate({ id: item.id, decision: 'approve' })}
                  className="rounded-lg bg-emerald-700 px-3 py-2 text-white"
                >
                  Aprobar
                </button>
                <button
                  disabled={review.isPending}
                  onClick={() => review.mutate({ id: item.id, decision: 'reject' })}
                  className="rounded-lg bg-rose-800 px-3 py-2 text-white"
                >
                  Rechazar
                </button>
              </div>
            </article>
          ))}
        {review.error && (
          <p role="alert" className="text-rose-300">
            {review.error.message}
          </p>
        )}
      </section>
    </div>
  );
}
