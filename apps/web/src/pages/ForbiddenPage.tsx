import { Link } from 'react-router';

export function ForbiddenPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-4 text-center">
      <p className="text-5xl font-black text-slate-700">403</p>
      <h1 className="mt-2 text-xl font-bold text-white">No tienes permisos para esta sección</h1>
      <p className="mt-1 text-slate-400">Tu rol no autoriza el acceso a este módulo.</p>
      <Link
        to="/"
        className="mt-4 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500"
      >
        Volver al inicio
      </Link>
    </div>
  );
}
