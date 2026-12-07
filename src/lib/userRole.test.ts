import { describe, expect, it } from 'vitest';
import { selectUserRole } from './userRole';

describe('selectUserRole', () => {
  it('keeps admin access when an account is also a property owner', () => {
    expect(selectUserRole(['property_owner', 'admin'])).toBe('admin');
  });

  it('uses property owner access when no admin role is present', () => {
    expect(selectUserRole(['guest', 'property_owner'])).toBe('property_owner');
  });

  it('returns no role for an account without roles', () => {
    expect(selectUserRole([])).toBeNull();
  });
});
