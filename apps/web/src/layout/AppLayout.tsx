import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { navItemsForRole, roleLabel } from './NavItems';

export function AppLayout() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  if (!user) return null;
  const items = navItemsForRole(user.role);

  const nav = (
    <nav className="flex flex-col gap-1">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `rounded-lg px-3 py-2 text-sm font-medium transition ${
              isActive ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-800'
            }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex h-screen w-screen">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 flex-col border-r border-slate-800 bg-slate-900 p-4 md:flex">
        <div className="mb-6 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-600 font-black text-white">
            FT
          </div>
          <span className="text-lg font-bold text-white">Inventario</span>
        </div>
        {nav}
        <div className="mt-auto border-t border-slate-800 pt-3">
          <p className="truncate text-sm font-semibold text-white">{user.email}</p>
          <p className="text-xs text-slate-400">{roleLabel(user.role)}</p>
          <button
            type="button"
            onClick={() => void signOut()}
            className="mt-2 w-full rounded-lg bg-slate-800 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64 bg-slate-900 p-4">
            <div className="mb-6 flex items-center justify-between">
              <span className="text-lg font-bold text-white">Inventario</span>
            </div>
            {nav}
            <div className="mt-6 border-t border-slate-800 pt-3">
              <p className="truncate text-sm font-semibold text-white">{user.email}</p>
              <p className="text-xs text-slate-400">{roleLabel(user.role)}</p>
              <button
                type="button"
                onClick={() => void signOut()}
                className="mt-2 w-full rounded-lg bg-slate-800 py-2 text-sm font-medium text-slate-200"
              >
                Cerrar sesión
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-3 md:hidden">
          <span className="font-bold text-white">Inventario Fibra Telmex</span>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200"
          >
            Menú
          </button>
        </header>
        <main className="flex-1 overflow-auto bg-slate-950 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
