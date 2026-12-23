import { useAuth } from '../../auth/AuthContext';

export function InstallerDashboard() {
  const { user } = useAuth();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-white">Mis materiales</h1>
      <p className="text-slate-400">Sesión de {user!.email}</p>
      <p className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-400">
        Entregas y materiales asignados se implementan en Fase 3 (solo verás tus propios datos).
      </p>
    </div>
  );
}
