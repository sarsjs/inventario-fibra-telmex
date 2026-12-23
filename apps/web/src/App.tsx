import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { LoginPage } from './auth/LoginPage';
import { RequireAuth, RequireRole } from './auth/guards';
import { useAuth } from './auth/AuthContext';
import { AppLayout } from './layout/AppLayout';
import { ForbiddenPage } from './pages/ForbiddenPage';
import type { Role } from './lib/types';

const AdminDashboard = lazy(() =>
  import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
);
const CatalogPage = lazy(() =>
  import('./pages/admin/CatalogPage').then((m) => ({ default: m.CatalogPage })),
);
const UsersPage = lazy(() =>
  import('./pages/admin/UsersPage').then((m) => ({ default: m.UsersPage })),
);
const InstallerDashboard = lazy(() =>
  import('./pages/installer/InstallerDashboard').then((m) => ({ default: m.InstallerDashboard })),
);
const WarehouseDashboard = lazy(() =>
  import('./pages/warehouse/WarehouseDashboard').then((m) => ({ default: m.WarehouseDashboard })),
);
const InventoryPage = lazy(() =>
  import('./pages/warehouse/InventoryPage').then((m) => ({ default: m.InventoryPage })),
);

function RoleHomeRedirect() {
  const { user } = useAuth();
  const home: Record<Role, string> = {
    administrator: '/admin',
    warehouse_manager: '/warehouse',
    installer: '/installer',
  };
  return <Navigate to={user ? home[user.role] : '/login'} replace />;
}

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <RoleHomeRedirect /> },
      {
        path: 'admin',
        element: (
          <RequireRole role="administrator">
            <AdminDashboard />
          </RequireRole>
        ),
      },
      {
        path: 'admin/catalog',
        element: (
          <RequireRole role="administrator">
            <CatalogPage />
          </RequireRole>
        ),
      },
      {
        path: 'admin/inventory',
        element: (
          <RequireRole role="administrator">
            <InventoryPage />
          </RequireRole>
        ),
      },
      {
        path: 'admin/users',
        element: (
          <RequireRole role="administrator">
            <UsersPage />
          </RequireRole>
        ),
      },
      {
        path: 'warehouse',
        element: (
          <RequireRole role="warehouse_manager">
            <WarehouseDashboard />
          </RequireRole>
        ),
      },
      {
        path: 'warehouse/inventory',
        element: (
          <RequireRole role="warehouse_manager">
            <InventoryPage />
          </RequireRole>
        ),
      },
      {
        path: 'warehouse/serials',
        element: (
          <RequireRole role="warehouse_manager">
            <InventoryPage />
          </RequireRole>
        ),
      },
      {
        path: 'installer',
        element: (
          <RequireRole role="installer">
            <InstallerDashboard />
          </RequireRole>
        ),
      },
    ],
  },
  { path: '/forbidden', element: <ForbiddenPage /> },
]);

export default function App() {
  return (
    <Suspense fallback={<main role="status">Cargando…</main>}>
      <RouterProvider router={router} />
    </Suspense>
  );
}
