export type AppRole = 'super_admin' | 'admin' | 'property_owner' | 'guest';

const rolePriority: AppRole[] = ['super_admin', 'admin', 'property_owner', 'guest'];

export const roleLabels: Record<AppRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  property_owner: 'Property Manager',
  guest: 'Guest',
};

export function selectUserRole(roles: readonly string[]): AppRole | null {
  return rolePriority.find((role) => roles.includes(role)) ?? null;
}

/** Admin and Super Admin accounts; only a Super Admin may create or change them. */
export function isAdminRole(role: string | null | undefined): boolean {
  return role === 'admin' || role === 'super_admin';
}
