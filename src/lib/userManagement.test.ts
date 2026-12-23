import { describe, expect, it, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

import { userActionBlockReason } from './userManagement';

describe('userActionBlockReason', () => {
  it.each(['set_role', 'set_active', 'delete'] as const)('blocks an admin from %s on their own account', (action) => {
    expect(userActionBlockReason({ action, isSelf: true, ownedProperties: 0 })).toMatch(/your own/);
  });

  it('blocks deleting a user who still owns properties', () => {
    expect(userActionBlockReason({ action: 'delete', isSelf: false, ownedProperties: 1 })).toMatch(/owns properties/);
  });

  it('allows deleting a user with no properties', () => {
    expect(userActionBlockReason({ action: 'delete', isSelf: false, ownedProperties: 0 })).toBeNull();
  });

  it('lets only a super admin create an admin or super admin', () => {
    for (const newRole of ['admin', 'super_admin']) {
      expect(userActionBlockReason({ action: 'set_role', isSelf: false, ownedProperties: 0, targetRole: 'guest', newRole })).toMatch(/Only a Super Admin/);
      expect(userActionBlockReason({ action: 'set_role', isSelf: false, ownedProperties: 0, targetRole: 'guest', newRole, callerIsSuperAdmin: true })).toBeNull();
    }
  });

  it.each(['set_role', 'set_active', 'delete'] as const)('lets only a super admin %s on an existing admin', (action) => {
    expect(userActionBlockReason({ action, isSelf: false, ownedProperties: 0, targetRole: 'admin', newRole: 'guest' })).toMatch(/Only a Super Admin/);
    expect(userActionBlockReason({ action, isSelf: false, ownedProperties: 0, targetRole: 'admin', newRole: 'guest', callerIsSuperAdmin: true })).toBeNull();
  });

  it('lets a regular admin change guests and property managers', () => {
    expect(userActionBlockReason({ action: 'set_role', isSelf: false, ownedProperties: 0, targetRole: 'guest', newRole: 'property_owner' })).toBeNull();
  });

  it('allows changing role and status of a property owner', () => {
    expect(userActionBlockReason({ action: 'set_role', isSelf: false, ownedProperties: 3 })).toBeNull();
    expect(userActionBlockReason({ action: 'set_active', isSelf: false, ownedProperties: 3 })).toBeNull();
  });
});
