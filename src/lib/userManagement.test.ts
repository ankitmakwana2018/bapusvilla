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

  it('allows changing role and status of a property owner', () => {
    expect(userActionBlockReason({ action: 'set_role', isSelf: false, ownedProperties: 3 })).toBeNull();
    expect(userActionBlockReason({ action: 'set_active', isSelf: false, ownedProperties: 3 })).toBeNull();
  });
});
