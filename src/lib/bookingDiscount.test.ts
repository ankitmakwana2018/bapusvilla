import { describe, expect, it } from 'vitest';
import { priceAfterDiscount } from './bookingDiscount';

// Owner price 10,000 + 10% commission = 11,000 before tax, 18% tax = 12,980 total.
const booking = { total: 12980, subtotal: 11000, tax: 1980, ownerAmount: 10000, commission: 1000 };

describe('admin discount on confirmation', () => {
  it('leaves everything unchanged when the price is not lowered', () => {
    expect(priceAfterDiscount(booking, 12980)).toEqual({ valid: true, discount: 0, subtotal: 11000, tax: 1980, commission: 1000 });
  });
  it('takes the discount out of the commission, not the owner amount', () => {
    const result = priceAfterDiscount(booking, 12390);
    expect(result).toEqual({ valid: true, discount: 590, subtotal: 10500, tax: 1890, commission: 500 });
  });
  it('shows a negative commission when the discount is larger than the commission', () => {
    expect(priceAfterDiscount(booking, 11210).commission).toBe(-500);
  });
  it('rejects a price above the current total, zero, or with paise', () => {
    expect(priceAfterDiscount(booking, 13000).valid).toBe(false);
    expect(priceAfterDiscount(booking, 0).valid).toBe(false);
    expect(priceAfterDiscount(booking, 12000.5).valid).toBe(false);
  });
});
