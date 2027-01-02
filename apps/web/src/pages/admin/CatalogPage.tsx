import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useCallback } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { apiRequest } from '../../lib/api';
import { BarcodeScanner } from '../../components/mobile/BarcodeScanner';

interface Category {
  id: string;
  name: string;
  unit: string;
}

interface Product {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  barcode: string | null;
  qrContent: string | null;
  categoryId: string;
  category: Category;
  requiresSerial: boolean;
  unit: string | null;
  minStock: number | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ProductsResponse {
  data: Product[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

type Mode = 'create' | 'edit';

export function CatalogPage() {
  const { token } = useAuth();
  const qc = useQueryClient();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const [scanInput, setScanInput] = useState('');
  const [scanMode, setScanMode] = useState<'none' | 'sku' | 'barcode' | 'qrContent'>('none');
  const [editMode, setEditMode] = useState<Mode | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [catId, setCatId] = useState('');
  const [unit, setUnit] = useState('');
  const [minStock, setMinStock] = useState('');
  const [barcode, setBarcode] = useState('');
  const [qrContent, setQrContent] = useState('');
  const [reqSerial, setReqSerial] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // Formulario de categoría
  const [catName, setCatName] = useState('');
  const [catUnit, setCatUnit] = useState('');
  const [showCatForm, setShowCatForm] = useState(false);

  const VALID_UNITS = ['piece', 'meter', 'kg', 'roll', 'paquete'];
  const UNIT_LABELS: Record<string, string> = {
    piece: 'Pieza',
    meter: 'Metro',
    kg: 'Kilogramo',
    roll: 'Rollo',
    paquete: 'Paquete',
  };

  const cats = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiRequest<Category[]>('/v1/categories', token!),
    enabled: Boolean(token),
  });

  const prods = useQuery<ProductsResponse>({
    queryKey: ['products', search, catFilter, activeFilter, page],
    queryFn: () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (catFilter) params.set('categoryId', catFilter);
      if (activeFilter !== '') params.set('active', activeFilter);
      params.set('page', String(page));
      params.set('pageSize', String(50));
      return apiRequest<ProductsResponse>(`/v1/products?${params.toString()}`, token!);
    },
    enabled: Boolean(token),
  });

  const createProd = useMutation({
    mutationFn: (b: {
      sku: string;
      name: string;
      description: string;
      categoryId: string;
      requiresSerial: boolean;
      barcode: string;
      qrContent: string;
      unit: string;
      minStock: string;
      active: boolean;
    }) =>
      apiRequest('/v1/products', token!, {
        method: 'POST',
        body: JSON.stringify({
          sku: b.sku,
          name: b.name,
          description: b.description || undefined,
          categoryId: b.categoryId,
          requiresSerial: b.requiresSerial,
          barcode: b.barcode || undefined,
          qrContent: b.qrContent || undefined,
          unit: b.unit || undefined,
          minStock: b.minStock ? Number(b.minStock) : undefined,
          active: b.active,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      resetForm();
      setEditMode(null);
      setPage(1);
    },
    onError: (err: Error) => {
      alert(err.message || 'Error al crear producto');
    },
  });

  const updateProd = useMutation({
    mutationFn: ({
      id,
      b,
    }: {
      id: string;
      b: Partial<{
        sku: string;
        name: string;
        description: string;
        categoryId: string;
        requiresSerial: boolean;
        barcode: string;
        qrContent: string;
        unit: string;
        minStock: string;
        active: boolean;
      }>;
    }) =>
      apiRequest(`/v1/products/${id}`, token!, {
        method: 'PATCH',
        body: JSON.stringify({
          ...(b.sku !== undefined ? { sku: b.sku } : {}),
          ...(b.name !== undefined ? { name: b.name } : {}),
          ...(b.description !== undefined
            ? { description: b.description === '' ? null : b.description }
            : {}),
          ...(b.categoryId !== undefined ? { categoryId: b.categoryId } : {}),
          ...(b.requiresSerial !== undefined ? { requiresSerial: b.requiresSerial } : {}),
          ...(b.barcode !== undefined ? { barcode: b.barcode === '' ? null : b.barcode } : {}),
          ...(b.qrContent !== undefined
            ? { qrContent: b.qrContent === '' ? null : b.qrContent }
            : {}),
          ...(b.unit !== undefined ? { unit: b.unit === '' ? null : b.unit } : {}),
          ...(b.minStock !== undefined
            ? { minStock: b.minStock === '' ? null : Number(b.minStock) }
            : {}),
          ...(b.active !== undefined ? { active: b.active } : {}),
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      resetForm();
      setEditMode(null);
      setEditingId(null);
    },
    onError: (err: Error) => {
      alert(err.message || 'Error al actualizar producto');
    },
  });

  const createCat = useMutation({
    mutationFn: (b: { name: string; unit?: string }) =>
      apiRequest('/v1/categories', token!, { method: 'POST', body: JSON.stringify(b) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      qc.invalidateQueries({ queryKey: ['products'] });
      setCatName('');
      setCatUnit('');
      setShowCatForm(false);
    },
    onError: (err: Error) => {
      alert(err.message || 'Error al crear categoría');
    },
  });

  const resetForm = useCallback(() => {
    setSku('');
    setName('');
    setDescription('');
    setCatId('');
    setUnit('');
    setMinStock('');
    setBarcode('');
    setQrContent('');
    setReqSerial(false);
    setScanInput('');
    setScanMode('none');
    setIsActive(true);
  }, []);

  const handleScanResult = useCallback(
    (value: string) => {
      setScanInput(value);
      if (scanMode === 'sku') {
        setSku(value);
        setEditMode('create');
        resetForm();
        setSku(value);
        setScanMode('none');
      } else if (scanMode === 'barcode') {
        setBarcode(value);
        setScanMode('none');
      } else if (scanMode === 'qrContent') {
        setQrContent(value);
        setScanMode('none');
      } else {
        setSearch(value);
        setPage(1);
        setScanMode('none');
      }
    },
    [scanMode, resetForm],
  );

  const handleEdit = (product: Product) => {
    setEditMode('edit');
    setEditingId(product.id);
    setSku(product.sku);
    setName(product.name);
    setDescription(product.description ?? '');
    setCatId(product.categoryId);
    setUnit(product.unit ?? '');
    setMinStock(product.minStock?.toString() ?? '');
    setBarcode(product.barcode ?? '');
    setQrContent(product.qrContent ?? '');
    setReqSerial(product.requiresSerial);
    setIsActive(product.active);
  };

  const isSku1468270 = sku === '1468270';

  // El SKU 1468270 siempre requiere seguimiento de serie, tanto en creación como en edición
  const isSerialDisabledFor1468270 = isSku1468270;

  const visibleProducts = (prods.data?.data ?? []).filter((p) => {
    // El filtrado por búsqueda ya se hace en el backend; este filtro local es solo
    // una capa adicional para consistencia visual con los filtros de categoría/estado.
    const matchCat = !catFilter || p.categoryId === catFilter;
    const matchActive = activeFilter === '' || p.active === (activeFilter === 'true');
    return matchCat && matchActive;
  });

  const isCreateDisabled = !sku || !name || !catId || (isSku1468270 && !reqSerial);

  const currentPage = prods.data?.page ?? page;
  const totalPages = prods.data?.totalPages ?? 1;
  const totalItems = prods.data?.total ?? 0;

  const goToPage = (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages) return;
    setPage(nextPage);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Catálogo de productos</h1>
          <p className="text-sm text-slate-400">
            Gestión de SKU, códigos de barras, QR, unidades y stock mínimo.
          </p>
        </div>

        {editMode === null && (
          <button
            onClick={() => {
              setEditMode('create');
              resetForm();
            }}
            className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500"
          >
            + Nuevo producto
          </button>
        )}
        {editMode === null && (
          <button
            onClick={() => setShowCatForm((prev) => !prev)}
            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700"
          >
            + Nueva categoría
          </button>
        )}
      </div>

      {/* Formulario de creación de categoría */}
      {showCatForm && (
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-6">
          <h2 className="text-lg font-bold text-white mb-4">Nueva categoría</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createCat.mutate({ name: catName, unit: catUnit || undefined });
            }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Nombre *</label>
              <input
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                placeholder="Ej: Fibra óptica"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Unidad por defecto (opcional)
              </label>
              <select
                value={catUnit}
                onChange={(e) => setCatUnit(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
              >
                <option value="">Sin asignar</option>
                {VALID_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {UNIT_LABELS[u]}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCatForm(false)}
                className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={createCat.isPending}
                className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 hover:bg-sky-500"
              >
                Crear categoría
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Escáner de códigos */}
      {editMode === null && (
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
          <h2 className="text-lg font-bold text-white mb-3">Escanear código QR o de barras</h2>
          <p className="text-sm text-slate-400 mb-3">
            Escanea el código de un producto para buscarlo en el catálogo o copiar su código a un
            campo.
          </p>
          <BarcodeScanner
            onScan={(value) => {
              handleScanResult(value);
            }}
            disabled={editMode !== null}
            label="Escanear código de producto"
          />
          {scanInput && (
            <div className="mt-3 rounded-lg bg-sky-900/30 border border-sky-800/50 px-3 py-2">
              <p className="text-xs text-sky-300 font-medium">Código leído:</p>
              <p className="text-sm text-white font-mono break-all">{scanInput}</p>
              <button
                type="button"
                onClick={() => setScanInput('')}
                className="mt-1 text-xs text-sky-400 underline hover:text-sky-300"
              >
                Limpiar
              </button>
            </div>
          )}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setScanMode('sku')}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-700"
            >
              Usar como SKU
            </button>
            <button
              type="button"
              onClick={() => setScanMode('barcode')}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-700"
            >
              Usar como código de barras
            </button>
            <button
              type="button"
              onClick={() => setScanMode('qrContent')}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-700"
            >
              Usar como QR
            </button>
          </div>
        </div>
      )}

      {/* Búsqueda y filtros */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
          <label className="block text-xs font-semibold text-slate-400 mb-2">
            Buscar (SKU, nombre, descripción, código de barras, QR)
          </label>
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
            placeholder="Escribir para buscar..."
          />
        </div>
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
          <label className="block text-xs font-semibold text-slate-400 mb-2">Categoría</label>
          <select
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
          >
            <option value="">Todas</option>
            {(cats.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
          <label className="block text-xs font-semibold text-slate-400 mb-2">Estado</label>
          <select
            value={activeFilter}
            onChange={(e) => {
              setActiveFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
          >
            <option value="">Todos</option>
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
          </select>
        </div>
        <div className="flex items-end">
          <button
            onClick={() => {
              setSearch('');
              setCatFilter('');
              setActiveFilter('');
              setPage(1);
            }}
            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700"
          >
            Limpiar filtros
          </button>
        </div>
      </div>

      {/* Formulario de creación / edición de producto */}
      {editMode && (
        <div className="rounded-xl border border-slate-700 bg-slate-900 p-6">
          <h2 className="text-lg font-bold text-white mb-4">
            {editMode === 'create' ? 'Nuevo producto' : 'Editar producto'}
          </h2>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const payload = {
                sku,
                name,
                description,
                categoryId: catId,
                requiresSerial: reqSerial,
                barcode,
                qrContent,
                unit,
                minStock,
                active: isActive,
              };
              if (editMode === 'create') {
                createProd.mutate(payload as Parameters<typeof createProd.mutate>[0]);
              } else if (editingId) {
                updateProd.mutate({ id: editingId, b: payload });
              }
            }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
          >
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-400 mb-1">SKU *</label>
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                disabled={editMode === 'edit'}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                placeholder="Ej: ONT-ZTE-F670L"
                required
              />
              {isSku1468270 && (
                <p className="mt-1 text-xs text-sky-300">
                  El SKU 1468270 requiere seguimiento de número de serie obligatorio.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Nombre *</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                placeholder="Nombre del producto"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Descripción</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                placeholder="Descripción opcional"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Categoría *</label>
              <select
                value={catId}
                onChange={(e) => setCatId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                required
              >
                <option value="">Seleccionar categoría</option>
                {(cats.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Unidad (opcional)
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
              >
                <option value="">Sin asignar</option>
                {VALID_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {UNIT_LABELS[u]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Stock mínimo
              </label>
              <input
                type="number"
                min="0"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                placeholder="0"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Código de barras
              </label>
              <input
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                placeholder="Código de barras (ej. 1234567890123)"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Contenido QR
              </label>
              <input
                value={qrContent}
                onChange={(e) => setQrContent(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white"
                placeholder="Contenido QR (ej. https://inventario.telmex.com/product/123)"
              />
            </div>

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={reqSerial}
                  onChange={(e) => setReqSerial(e.target.checked)}
                  disabled={isSerialDisabledFor1468270}
                />
                Seguimiento de número de serie
              </label>
              {isSku1468270 && (
                <span className="text-xs text-sky-300">Obligatorio para este SKU</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Activo
              </label>
            </div>

            <div className="md:col-span-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setEditMode(null);
                  setEditingId(null);
                }}
                className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-300 hover:bg-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={
                  editMode === 'create'
                    ? createProd.isPending || isCreateDisabled
                    : updateProd.isPending
                }
                className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 hover:bg-sky-500"
              >
                {editMode === 'create' ? 'Crear producto' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabla de productos */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900/50 text-slate-400">
              <tr>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3">Descripción</th>
                <th className="px-4 py-3">Categoría</th>
                <th className="px-4 py-3">Unidad</th>
                <th className="px-4 py-3 text-right">Stock mín.</th>
                <th className="px-4 py-3">Código de barras</th>
                <th className="px-4 py-3">QR</th>
                <th className="px-4 py-3">Serie</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 bg-slate-900 text-slate-200">
              {visibleProducts.length === 0 && (
                <tr>
                  <td colSpan={11} className="px-4 py-8 text-center text-slate-500">
                    No se encontraron productos.
                  </td>
                </tr>
              )}
              {visibleProducts.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-mono text-sky-300">{p.sku}</td>
                  <td className="px-4 py-3 font-semibold text-white">{p.name}</td>
                  <td className="px-4 py-3 text-slate-400">{p.description ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                      {p.category?.name}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    {p.unit ? (UNIT_LABELS[p.unit] ?? p.unit) : '—'}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-300">{p.minStock ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-400">{p.barcode ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-400">{p.qrContent ?? '—'}</td>
                  <td className="px-4 py-3">
                    {p.requiresSerial ? (
                      <span className="rounded-full bg-sky-950 px-2 py-0.5 text-xs text-sky-300">
                        Sí
                      </span>
                    ) : (
                      <span className="text-slate-500">No</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {p.active ? (
                      <span className="rounded-full bg-emerald-950 px-2 py-0.5 text-xs text-emerald-300">
                        Activo
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-700 px-2 py-0.5 text-xs text-slate-500">
                        Inactivo
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => handleEdit(p)}
                      className="text-xs text-sky-400 hover:text-sky-300 underline"
                    >
                      Editar
                    </button>
                    {p.active ? (
                      <button
                        onClick={() => updateProd.mutate({ id: p.id, b: { active: false } })}
                        className="ml-2 text-xs text-rose-400 hover:text-rose-300 underline"
                      >
                        Desactivar
                      </button>
                    ) : (
                      <button
                        onClick={() => updateProd.mutate({ id: p.id, b: { active: true } })}
                        className="ml-2 text-xs text-emerald-400 hover:text-emerald-300 underline"
                      >
                        Activar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-4 text-sm">
          <div className="text-slate-400">
            Página {currentPage} de {totalPages} · {totalItems} productos
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage <= 1 || prods.isPending}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-700"
            >
              Anterior
            </button>
            <button
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage >= totalPages || prods.isPending}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-700"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}

      {prods.isPending && <p className="text-sm text-slate-500">Cargando productos...</p>}
    </div>
  );
}
