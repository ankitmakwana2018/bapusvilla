import { describe, expect, it } from 'vitest';
import { isPublicPropertyId } from './publicPropertyId';

describe('public property identifiers', () => {
  it('rejects sample listing slugs', () => {
    expect(isPublicPropertyId('palm-beach-resort')).toBe(false);
    expect(isPublicPropertyId('luxury-villa-goa')).toBe(false);
  });
  it('allows real property identifiers', () => {
    expect(isPublicPropertyId('e764b8ae-4275-4359-b458-733198e680c7')).toBe(true);
  });
  it('rejects absent and malformed identifiers', () => {
    expect(isPublicPropertyId(undefined)).toBe(false);
    expect(isPublicPropertyId('default')).toBe(false);
  });
});