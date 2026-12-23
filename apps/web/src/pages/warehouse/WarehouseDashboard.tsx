import { useAuth } from '../../auth/AuthContext';

export function WarehouseDashboard() {
  const { user } = useAuth();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-white">Almacén</h1>
      <p className="text-slate-400">Sesión de {user!.email}</p>
      <p className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-400">
        Las funciones de almacén (entradas, inventario, entregas) se implementan en Fase 2.
      </p>
    </div>
  );
}
