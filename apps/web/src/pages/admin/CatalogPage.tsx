import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';

interface Category {
  id: string;
  name: string;
  unit: string;
}
interface Product {
  id: string;
  sku: string;
  name: string;
  categoryId: string;
  category: Category;
  requiresSerial: boolean;
}

async function apiGet<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`http://localhost:3000${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}
async function apiPost<T>(path: string, token: string, body: unknown): Promise<T> {
  const res = await fetch(`http://localhost:3000${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

export function CatalogPage() {
  const { token } = useAuth();
  const qc = useQueryClient();
  const cats = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiGet<Category[]>('/v1/categories', token!),
    enabled: Boolean(token),
  });
  const prods = useQuery({
    queryKey: ['products'],
    queryFn: () => apiGet<Product[]>('/v1/products', token!),
    enabled: Boolean(token),
  });

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [catId, setCatId] = useState('');
  const [reqSerial, setReqSerial] = useState(false);
  const [catName, setCatName] = useState('');
  const [catUnit, setCatUnit] = useState('piece');

  const createProd = useMutation({
    mutationFn: (b: { sku: string; name: string; categoryId: string; requiresSerial: boolean }) =>
      apiPost('/v1/products', token!, b),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      setSku('');
      setName('');
    },
  });
  const createCat = useMutation({
    mutationFn: (b: { name: string; unit: string }) => apiPost('/v1/categories', token!, b),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      setCatName('');
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-white">Catálogo</h1>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <form
          className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            createCat.mutate({ name: catName, unit: catUnit });
          }}
        >
          <h2 className="font-bold text-white">Nueva categoría</h2>
          <input
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="Nombre"
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            required
          />
          <select
            value={catUnit}
            onChange={(e) => setCatUnit(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
          >
            <option value="piece">Pieza</option>
            <option value="meter">Metro</option>
            <option value="kg">Kilogramo</option>
            <option value="roll">Rollo</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Crear
          </button>
        </form>

        <form
          className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            createProd.mutate({ sku, name, categoryId: catId, requiresSerial: reqSerial });
          }}
        >
          <h2 className="font-bold text-white">Nuevo producto</h2>
          <input
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            placeholder="SKU"
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            required
          />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre"
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            required
          />
          <select
            value={catId}
            onChange={(e) => setCatId(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            required
          >
            <option value="">Categoría</option>
            {(cats.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={reqSerial}
              onChange={(e) => setReqSerial(e.target.checked)}
            />{' '}
            Requiere número de serie
          </label>
          <button
            type="submit"
            className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Crear
          </button>
        </form>
      </div>

      <div className="rounded-xl border border-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900 text-slate-400">
            <tr>
              <th className="px-4 py-2">SKU</th>
              <th className="px-4 py-2">Nombre</th>
              <th className="px-4 py-2">Categoría</th>
              <th className="px-4 py-2">Serie</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 bg-slate-900/50 text-slate-200">
            {(prods.data ?? []).map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-2">{p.sku}</td>
                <td className="px-4 py-2">{p.name}</td>
                <td className="px-4 py-2">{p.category?.name}</td>
                <td className="px-4 py-2">{p.requiresSerial ? 'Sí' : 'No'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
