import { Navigate, useLocation } from 'react-router';
import { useAuth } from './AuthContext';
import type { Role } from '../lib/types';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return null;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return <>{children}</>;
}

export function RequireRole({ role, children }: { role: Role; children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user || user.role !== role) return <Navigate to="/forbidden" replace />;
  return <>{children}</>;
}
