import { useAuth } from '../../auth/AuthContext';
import { roleLabel } from '../../layout/NavItems';

export function AdminDashboard() {
  const { user } = useAuth();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-white">Panel de administración</h1>
      <p className="text-slate-400">
        Sesión de <span className="text-white">{roleLabel(user!.role)}</span> · {user!.email}
      </p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-sm text-slate-400">Usuarios</p>
          <p className="text-2xl font-bold text-white">Gestión</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-sm text-slate-400">Catálogo</p>
          <p className="text-2xl font-bold text-white">Fase 2</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-sm text-slate-400">Inventario</p>
          <p className="text-2xl font-bold text-white">Fase 2</p>
        </div>
      </div>
    </div>
  );
}
