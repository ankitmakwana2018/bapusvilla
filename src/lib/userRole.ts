export type AppRole = 'admin' | 'property_owner' | 'guest';

const rolePriority: AppRole[] = ['admin', 'property_owner', 'guest'];

export function selectUserRole(roles: readonly string[]): AppRole | null {
  return rolePriority.find((role) => roles.includes(role)) ?? null;
}
