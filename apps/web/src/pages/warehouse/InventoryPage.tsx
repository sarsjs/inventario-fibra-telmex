import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthContext';
import { useLocation } from 'react-router';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../lib/api';

interface ProductOption {
  id: string;
  sku: string;
  name: string;
  requiresSerial: boolean;
  active: boolean;
}
interface WarehouseOption {
  id: string;
  name: string;
}
interface StockRow {
  id: string;
  product: {
    id: string;
    sku: string;
    name: string;
    requiresSerial: boolean;
    category: { name: string };
  };
  warehouse: { id: string; name: string };
  quantity: number;
  availableSerialCount?: number | null;
  serialDifference?: number | null;
}
interface SerialRow {
  id: string;
  serial: string;
  status: string;
  product: { sku: string; name: string };
}

export function InventoryPage() {
  const { token } = useAuth();
  const location = useLocation();
  const [mode, setMode] = useState<'stock' | 'serials'>(() =>
    location.pathname.endsWith('/serials') ? 'serials' : 'stock',
  );
  useEffect(() => {
    setMode(location.pathname.endsWith('/serials') ? 'serials' : 'stock');
  }, [location.pathname]);
  const [productId, setProductId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [serial, setSerial] = useState('');
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [adjustmentReason, setAdjustmentReason] = useState('');
  const qc = useQueryClient();
  const products = useQuery({
    queryKey: ['products'],
    queryFn: () => apiRequest<{ data: ProductOption[]; total: number }>('/v1/products', token!),
    enabled: Boolean(token),
  });
  const warehouses = useQuery({
    queryKey: ['warehouses'],
    queryFn: () => apiRequest<WarehouseOption[]>('/v1/warehouses', token!),
    enabled: Boolean(token),
  });
  const chosenProduct = products.data?.data?.find((item) => item.id === productId);
  const updateStock = useMutation({
    mutationFn: () =>
      apiRequest('/v1/stock/entry', token!, {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({ productId, warehouseId, quantity: Number(quantity) }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['stock'] });
      setQuantity('1');
    },
  });
  const addSerial = useMutation({
    mutationFn: () =>
      apiRequest('/v1/stock/serials', token!, {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({ productId, warehouseId, serial }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['serials'] });
      void qc.invalidateQueries({ queryKey: ['stock'] });
      setSerial('');
    },
  });
  const stock = useQuery({
    queryKey: ['stock'],
    queryFn: () => apiRequest<StockRow[]>('/v1/stock', token!),
    enabled: Boolean(token),
  });
  const serials = useQuery({
    queryKey: ['serials'],
    queryFn: () => apiRequest<SerialRow[]>('/v1/stock/serials', token!),
    enabled: Boolean(token),
  });
  const reconciliation = useQuery({
    queryKey: ['reconciliation'],
    queryFn: () => apiRequest<StockRow[]>('/v1/stock/reconciliation', token!),
    enabled: Boolean(token),
  });
  const adjustStock = useMutation({
    mutationFn: (row: StockRow) =>
      apiRequest('/v1/stock/adjust', token!, {
        method: 'POST',
        headers: { 'Idempotency-Key': crypto.randomUUID() },
        body: JSON.stringify({
          productId: row.product.id,
          warehouseId: row.warehouse.id,
          countedQuantity: Number(counts[row.id] ?? row.quantity),
          notes: adjustmentReason,
        }),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['stock'] });
      void qc.invalidateQueries({ queryKey: ['reconciliation'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <h1 className="text-2xl font-bold text-white">Inventario</h1>
        <button
          onClick={() => setMode('stock')}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium ${mode === 'stock' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'}`}
        >
          Stock
        </button>
        <button
          onClick={() => setMode('serials')}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium ${mode === 'serials' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'}`}
        >
          Series
        </button>
      </div>

      {mode === 'serials' && (
        <section className="rounded-2xl border border-emerald-900/70 bg-emerald-950/30 p-4">
          <h2 className="font-semibold text-white">Ingreso continuo por series</h2>
          <p className="mt-1 text-sm text-slate-400">
            Escanea el código o captura la serie; después de registrar, el campo queda listo para la
            siguiente. Las series duplicadas se rechazan.
          </p>
        </section>
      )}

      <form
        className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 md:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (chosenProduct?.requiresSerial) addSerial.mutate();
          else updateStock.mutate();
        }}
      >
        <label className="space-y-1 text-sm text-slate-300">
          Producto
          <select
            required
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white"
          >
            <option value="">Selecciona producto</option>
            {(products.data?.data ?? [])
              .filter((item) => item.active)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.sku} · {item.name}
                </option>
              ))}
          </select>
        </label>
        <label className="space-y-1 text-sm text-slate-300">
          Almacén
          <select
            required
            value={warehouseId}
            onChange={(event) => setWarehouseId(event.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white"
          >
            <option value="">Selecciona almacén</option>
            {(warehouses.data ?? []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        {chosenProduct?.requiresSerial ? (
          <label className="space-y-1 text-sm text-slate-300">
            Número de serie
            <input
              required
              value={serial}
              onChange={(event) => setSerial(event.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white"
            />
          </label>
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
        <div className="flex items-end">
          <button
            disabled={updateStock.isPending || addSerial.isPending}
            className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white"
          >
            {chosenProduct?.requiresSerial ? 'Registrar serie' : 'Registrar entrada'}
          </button>
        </div>
        {(updateStock.error || addSerial.error) && (
          <p role="alert" className="md:col-span-4 text-rose-300">
            {(updateStock.error || addSerial.error)?.message}
          </p>
        )}
      </form>

      {mode === 'stock' && (
        <>
          <div className="space-y-2 md:hidden">
            {(stock.data ?? []).map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-4"
              >
                <p className="font-mono text-sm font-semibold text-sky-300">{item.product.sku}</p>
                <h2 className="mt-1 font-semibold text-white">{item.product.name}</h2>
                <p className="mt-1 text-sm text-slate-400">
                  {item.product.category.name} · {item.warehouse.name}
                </p>
                <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-950 px-3 py-2">
                  <span className="text-xs text-slate-500">Existencia</span>
                  <span className="font-mono font-semibold text-emerald-300">
                    {Number(item.quantity)}
                  </span>
                </div>
              </article>
            ))}
          </div>
          <div className="hidden overflow-x-auto rounded-xl border border-slate-800 md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-slate-400">
                <tr>
                  <th className="px-4 py-2">SKU</th>
                  <th className="px-4 py-2">Producto</th>
                  <th className="px-4 py-2">Categoría</th>
                  <th className="px-4 py-2">Almacén</th>
                  <th className="px-4 py-2 text-right">Cantidad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 bg-slate-900/50 text-slate-200">
                {(stock.data ?? []).map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2">{s.product.sku}</td>
                    <td className="px-4 py-2">{s.product.name}</td>
                    <td className="px-4 py-2">{s.product.category.name}</td>
                    <td className="px-4 py-2">{s.warehouse.name}</td>
                    <td className="px-4 py-2 text-right font-mono">{Number(s.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {mode === 'stock' && (
        <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
          <div>
            <h2 className="font-semibold text-white">Conciliación de existencias</h2>
            <p className="text-sm text-slate-400">
              Captura el conteo físico. Cada diferencia genera un movimiento de ajuste auditado.
            </p>
          </div>
          <label className="block max-w-xl space-y-1 text-sm text-slate-300">
            Motivo del ajuste
            <input
              required
              value={adjustmentReason}
              onChange={(event) => setAdjustmentReason(event.target.value)}
              placeholder="Conteo físico, folio o motivo"
              className="w-full rounded-lg border border-slate-700 bg-slate-800 p-2 text-white"
            />
          </label>
          {reconciliation.error && (
            <p role="alert" className="text-rose-300">
              {reconciliation.error.message}
            </p>
          )}
          {adjustStock.error && (
            <p role="alert" className="text-rose-300">
              {adjustStock.error.message}
            </p>
          )}
          <div className="space-y-2">
            {(reconciliation.data ?? []).map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3 text-sm"
              >
                <div className="text-slate-200">
                  <strong>{row.product.sku}</strong> · {row.product.name} · {row.warehouse.name}
                  {row.product.requiresSerial && row.serialDifference !== 0 && (
                    <p className="text-amber-300">
                      Diferencia de series disponibles: {row.serialDifference}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Sistema: {Number(row.quantity)}</span>
                  <input
                    aria-label={'Conteo físico ' + row.product.sku}
                    type="number"
                    min="0"
                    step="any"
                    value={counts[row.id] ?? String(Number(row.quantity))}
                    onChange={(event) => setCounts({ ...counts, [row.id]: event.target.value })}
                    className="w-28 rounded-lg border border-slate-700 bg-slate-800 p-2 text-white"
                  />
                  <button
                    disabled={
                      adjustStock.isPending ||
                      !adjustmentReason.trim() ||
                      counts[row.id] === '' ||
                      Number.isNaN(Number(counts[row.id] ?? row.quantity)) ||
                      row.product.requiresSerial
                    }
                    onClick={() => adjustStock.mutate(row)}
                    className="rounded-lg bg-slate-700 px-3 py-2 text-white"
                  >
                    Ajustar
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500">
            Los productos controlados por serie se concilian registrando cada serie; el ajuste por
            cantidad queda desactivado para ellos.
          </p>
        </section>
      )}

      {mode === 'serials' && (
        <>
          <div className="space-y-2 md:hidden">
            {(serials.data ?? []).map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-4"
              >
                <p className="font-mono font-semibold text-sky-300">{item.serial}</p>
                <h2 className="mt-1 font-medium text-white">{item.product.name}</h2>
                <div className="mt-3 flex items-center justify-between text-sm">
                  <span className="text-slate-500">{item.product.sku}</span>
                  <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs text-slate-300">
                    {item.status}
                  </span>
                </div>
              </article>
            ))}
          </div>
          <div className="hidden overflow-x-auto rounded-xl border border-slate-800 md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-slate-400">
                <tr>
                  <th className="px-4 py-2">Serie</th>
                  <th className="px-4 py-2">Producto</th>
                  <th className="px-4 py-2">SKU</th>
                  <th className="px-4 py-2">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 bg-slate-900/50 text-slate-200">
                {(serials.data ?? []).map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2 font-mono">{s.serial}</td>
                    <td className="px-4 py-2">{s.product.name}</td>
                    <td className="px-4 py-2">{s.product.sku}</td>
                    <td className="px-4 py-2">{s.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
