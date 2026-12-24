import type { Role } from '../lib/types';

export type NavIcon =
  'dashboard' | 'catalog' | 'inventory' | 'deliveries' | 'users' | 'audit' | 'material' | 'series';

export interface NavItem {
  to: string;
  label: string;
  icon: NavIcon;
}

const ROLE_LABEL: Record<Role, string> = {
  administrator: 'Administrador',
  warehouse_manager: 'Almacén',
  installer: 'Instalador',
};

const ROLE_DESCRIPTION: Record<Role, string> = {
  administrator: 'Control total y trazabilidad',
  warehouse_manager: 'Operación, entregas y devoluciones',
  installer: 'Material asignado y consumos',
};

export function roleLabel(role: Role): string {
  return ROLE_LABEL[role];
}

export function roleDescription(role: Role): string {
  return ROLE_DESCRIPTION[role];
}

export function navItemsForRole(role: Role): NavItem[] {
  switch (role) {
    case 'administrator':
      return [
        { to: '/admin', label: 'Inicio', icon: 'dashboard' },
        { to: '/admin/catalog', label: 'Catálogo', icon: 'catalog' },
        { to: '/admin/deliveries', label: 'Entregas', icon: 'deliveries' },
        { to: '/admin/users', label: 'Usuarios', icon: 'users' },
        { to: '/admin/audit', label: 'Auditoría', icon: 'audit' },
      ];
    case 'warehouse_manager':
      return [
        { to: '/warehouse', label: 'Operación', icon: 'dashboard' },
        { to: '/warehouse/inventory', label: 'Inventario', icon: 'inventory' },
        { to: '/warehouse/serials', label: 'Series', icon: 'series' },
      ];
    case 'installer':
      return [{ to: '/installer', label: 'Mi material', icon: 'material' }];
  }
}
