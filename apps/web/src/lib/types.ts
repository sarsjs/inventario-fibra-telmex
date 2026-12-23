export type Role = 'administrator' | 'warehouse_manager' | 'installer';

export const ROLES: Role[] = ['administrator', 'warehouse_manager', 'installer'];

export interface AuthUser {
  id: string;
  firebaseUid: string;
  email: string;
  role: Role;
}

export interface UserProfile {
  id: string;
  firebaseUid: string | null;
  email: string;
  name: string;
  role: Role;
  status: 'invited' | 'active' | 'disabled';
  lastLoginAt: string | null;
  createdAt: string;
}
