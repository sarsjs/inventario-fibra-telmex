import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthContext';
import { useState } from 'react';

interface StockRow {
  id: string;
  product: { sku: string; name: string; category: { name: string } };
  warehouse: { name: string };
  quantity: number;
}
interface SerialRow {
  id: string;
  serial: string;
  status: string;
  product: { sku: string; name: string };
}

async function apiGet<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`http://localhost:3000${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
}

export function InventoryPage() {
  const { token } = useAuth();
  const [mode, setMode] = useState<'stock' | 'serials'>('stock');
  const stock = useQuery({
    queryKey: ['stock'],
    queryFn: () => apiGet<StockRow[]>('/v1/stock', token!),
    enabled: Boolean(token),
  });
  const serials = useQuery({
    queryKey: ['serials'],
    queryFn: () => apiGet<SerialRow[]>('/v1/stock/serials', token!),
    enabled: Boolean(token),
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

      {mode === 'stock' && (
        <div className="rounded-xl border border-slate-800">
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
      )}

      {mode === 'serials' && (
        <div className="rounded-xl border border-slate-800">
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
      )}
    </div>
  );
}
