import { describe, expect, it } from 'vitest';
import { allocateGuests, extraBedTotal, requiredRooms } from './guestPricing';

describe('extra guests and additional rooms', () => {
  it('allows exactly one guest above base capacity', () => {
    expect(allocateGuests(3, 2, 1)).toEqual([3]);
    expect(allocateGuests(4, 2, 1)).toBeNull();
  });
  it('charges the configured extra-bed price for each night', () => {
    expect(extraBedTotal(3, 2, 1, 750, 2)).toBe(1500);
    expect(extraBedTotal(2, 2, 1, 750, 2)).toBe(0);
  });
  it('splits larger parties across additional rooms without exceeding the extra-person limit', () => {
    expect(requiredRooms(7, 2)).toBe(3);
    expect(allocateGuests(7, 2, 3)).toEqual([3, 2, 2]);
    expect(extraBedTotal(7, 2, 3, 750, 2)).toBe(1500);
  });
  it('fills base capacity across rooms before charging for extras', () => {
    expect(allocateGuests(4, 2, 2)).toEqual([2, 2]);
    expect(extraBedTotal(4, 2, 2, 750, 3)).toBe(0);
  });
});