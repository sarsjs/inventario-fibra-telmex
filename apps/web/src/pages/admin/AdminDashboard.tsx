import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { useAuth } from '../../auth/AuthContext';
import { apiListUsers, apiRequest } from '../../lib/api';
import type { UserProfile } from '../../lib/types';

type Product = { id: string };
type StockRow = { id: string; quantity: number };
type Delivery = { id: string; status: string };

const shortcuts = [
  {
    to: '/admin/catalog',
    label: 'Administrar catálogo',
    detail: 'Productos y categorías',
    icon: '▦',
  },
  { to: '/admin/inventory', label: 'Ver inventario', detail: 'Existencias y series', icon: '◫' },
  { to: '/admin/deliveries', label: 'Revisar entregas', detail: 'Material y evidencia', icon: '↗' },
  { to: '/admin/users', label: 'Usuarios y roles', detail: 'Accesos de la app', icon: '♙' },
  { to: '/admin/audit', label: 'Abrir auditoría', detail: 'Actividad registrada', icon: '✓' },
  {
    to: '/admin/prototype',
    label: 'Probar interfaz completa',
    detail: 'Demo interactiva con datos de muestra',
    icon: '▣',
  },
];

function Metric({ label, value, note }: { label: string; value: number | string; note: string }) {
  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-white">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{note}</p>
    </article>
  );
}

export function AdminDashboard() {
  const { user, token } = useAuth();
  const users = useQuery({
    queryKey: ['users'],
    queryFn: () => apiListUsers(token!),
    enabled: Boolean(token),
  });
  const products = useQuery({
    queryKey: ['products'],
    queryFn: () => apiRequest<{ data: Product[]; total: number }>('/v1/products', token!),
    enabled: Boolean(token),
  });
  const stock = useQuery({
    queryKey: ['stock'],
    queryFn: () => apiRequest<StockRow[]>('/v1/stock', token!),
    enabled: Boolean(token),
  });
  const deliveries = useQuery({
    queryKey: ['admin-deliveries'],
    queryFn: () => apiRequest<Delivery[]>('/v1/assignments', token!),
    enabled: Boolean(token),
  });
  const activeUsers = (users.data ?? []).filter(
    (item: UserProfile) => item.status === 'active',
  ).length;
  const openDeliveries = (deliveries.data ?? []).filter((item) => item.status !== 'closed').length;
  const loading = users.isPending || products.isPending || stock.isPending || deliveries.isPending;
  const error = users.error || products.error || stock.error || deliveries.error;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-300">
          Control total y trazabilidad
        </p>
        <h1 className="mt-2 text-2xl font-bold text-white">Hola, {user?.email.split('@')[0]}</h1>
        <p className="mt-1 text-sm text-slate-400">
          Resumen de actividad y acceso rápido a la operación.
        </p>
      </header>

      {loading && (
        <p role="status" className="text-sm text-slate-400">
          Actualizando resumen…
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-900 bg-rose-950/40 p-3 text-sm text-rose-300"
        >
          {error.message}
        </p>
      )}

      <section aria-label="Resumen" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric label="Usuarios activos" value={activeUsers} note="Con acceso habilitado" />
        <Metric label="Productos" value={products.data?.data?.length ?? 0} note="En el catálogo" />
        <Metric
          label="Registros de stock"
          value={stock.data?.length ?? 0}
          note="Por almacén y producto"
        />
        <Metric label="Entregas abiertas" value={openDeliveries} note="Pendientes o en uso" />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-white">Accesos rápidos</h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shortcuts.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group flex items-center gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-4 transition hover:border-sky-700 hover:bg-slate-900/80"
            >
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-xl text-sky-300"
              >
                {item.icon}
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-white group-hover:text-sky-200">
                  {item.label}
                </span>
                <span className="mt-1 block text-sm text-slate-500">{item.detail}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
