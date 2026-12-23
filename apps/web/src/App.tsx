import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { LoginPage } from './auth/LoginPage';
import { RequireAuth, RequireRole } from './auth/guards';
import { useAuth } from './auth/AuthContext';
import { AppLayout } from './layout/AppLayout';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { CatalogPage } from './pages/admin/CatalogPage';
import { UsersPage } from './pages/admin/UsersPage';
import { ForbiddenPage } from './pages/ForbiddenPage';
import { InstallerDashboard } from './pages/installer/InstallerDashboard';
import { WarehouseDashboard } from './pages/warehouse/WarehouseDashboard';
import { InventoryPage } from './pages/warehouse/InventoryPage';
import type { Role } from './lib/types';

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
  return <RouterProvider router={router} />;
}
