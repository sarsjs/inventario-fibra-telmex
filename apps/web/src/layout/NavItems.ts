import type { Role } from '../lib/types';

export interface NavItem {
  to: string;
  label: string;
}

const ROLE_LABEL: Record<Role, string> = {
  administrator: 'Administrador',
  warehouse_manager: 'Almacén',
  installer: 'Instalador',
};

export function roleLabel(role: Role): string {
  return ROLE_LABEL[role];
}

export function navItemsForRole(role: Role): NavItem[] {
  switch (role) {
    case 'administrator':
      return [
        { to: '/admin', label: 'Panel' },
        { to: '/admin/catalog', label: 'Catálogo' },
        { to: '/admin/inventory', label: 'Inventario' },
        { to: '/admin/users', label: 'Usuarios' },
      ];
    case 'warehouse_manager':
      return [
        { to: '/warehouse', label: 'Panel' },
        { to: '/warehouse/inventory', label: 'Inventario' },
        { to: '/warehouse/serials', label: 'Series' },
      ];
    case 'installer':
      return [{ to: '/installer', label: 'Mis materiales' }];
  }
}
