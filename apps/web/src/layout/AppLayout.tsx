import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { navItemsForRole, roleDescription, roleLabel, type NavIcon } from './NavItems';

function NavGlyph({ icon }: { icon: NavIcon }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  const shapes: Record<NavIcon, React.ReactNode> = {
    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    catalog: (
      <>
        <path d="m12 2 8 4.5v9L12 20l-8-4.5v-9L12 2Z" />
        <path d="m4.5 6.8 7.5 4.3 7.5-4.3M12 20v-8.9" />
      </>
    ),
    inventory: (
      <>
        <path d="M4 5h16M4 12h16M4 19h16" />
        <path d="M7 5v14" />
      </>
    ),
    deliveries: (
      <>
        <path d="M3 6h11v12H3zM14 10h4l3 3v5h-7z" />
        <circle cx="7.5" cy="18" r="1.5" />
        <circle cx="17.5" cy="18" r="1.5" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 8v6M17 11h6" />
      </>
    ),
    audit: (
      <>
        <path d="M12 3 4.5 6v5c0 5 3.2 8.5 7.5 10 4.3-1.5 7.5-5 7.5-10V6L12 3Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    material: (
      <>
        <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
        <path d="m4.5 7.7 7.5 4.2 7.5-4.2M12 21v-9.1" />
      </>
    ),
    series: (
      <>
        <path d="M4 4h5v5H4zM15 4h5v5h-5zM4 15h5v5H4z" />
        <path d="M15 15h2v2h-2zM19 15v5M15 19h2" />
      </>
    ),
  };
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 shrink-0" {...common}>
      {shapes[icon]}
    </svg>
  );
}

export function AppLayout() {
  const { user, signOut } = useAuth();
  if (!user) return null;

  const items = navItemsForRole(user.role);
  const userLabel = user.email.split('@')[0] || user.email;
  const navLink = (item: (typeof items)[number], mobile = false) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.to === '/admin' || item.to === '/warehouse'}
      className={({ isActive }) =>
        mobile
          ? `flex min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition ${isActive ? 'text-sky-300' : 'text-slate-500 hover:text-slate-200'}`
          : `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${isActive ? 'bg-sky-500/15 text-sky-300 ring-1 ring-inset ring-sky-400/20' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`
      }
    >
      <NavGlyph icon={item.icon} />
      <span className={mobile ? 'max-w-full truncate' : ''}>{item.label}</span>
    </NavLink>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-slate-950 text-white md:flex-row">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-800 bg-slate-900/90 p-4 md:flex">
        <div className="mb-7 flex items-center gap-3 px-2 pt-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500 font-black text-slate-950">
            FT
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-wide">INVENTARIO FIBRA</p>
            <p className="text-xs text-slate-400">TELMEX</p>
          </div>
        </div>
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          {roleLabel(user.role)}
        </p>
        <nav className="flex flex-col gap-1">{items.map((item) => navLink(item))}</nav>
        <div className="mt-auto border-t border-slate-800 pt-4">
          <p className="truncate text-sm font-semibold">{userLabel}</p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
          <button
            type="button"
            onClick={() => void signOut()}
            className="mt-3 w-full rounded-xl bg-slate-800 px-3 py-2.5 text-sm text-slate-300 hover:bg-slate-700 hover:text-white"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-800/90 bg-slate-950/95 px-4 py-3 backdrop-blur md:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold tracking-wide">
                INVENTARIO FIBRA TELMEX
              </p>
              <p className="truncate text-xs text-slate-400">
                {roleLabel(user.role)} · {roleDescription(user.role)}
              </p>
              <p className="truncate text-[11px] text-slate-500">{userLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M10 17l5-5-5-5M15 12H3" />
                <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
              </svg>
            </button>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-5 md:px-7 md:pb-7 md:pt-7">
          <div className="mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>

        <nav
          aria-label="Navegación principal"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        >
          <div
            className="mx-auto grid max-w-xl"
            style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
          >
            {items.map((item) => navLink(item, true))}
          </div>
        </nav>
      </div>
    </div>
  );
}
