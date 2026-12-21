import { describe, expect, it } from 'vitest';
import { commissionAmount, listedMealOptions, listedPrice } from './commission';

describe('commission pricing', () => {
  it('lists an owner price of 1000 at 1100 with a 10% commission', () => {
    expect(listedPrice(1000, 10)).toBe(1100);
    expect(commissionAmount(1000, 10)).toBe(100);
  });
  it('keeps the owner price when commission is 0%', () => {
    expect(listedPrice(4500, 0)).toBe(4500);
    expect(commissionAmount(4500, 0)).toBe(0);
  });
  it('adds commission to paid meals and keeps complimentary breakfast free', () => {
    const listed = listedMealOptions({
      breakfast: { available: true, price: 0 },
      lunch: { available: true, price: 250 },
      dinner: { available: false, price: 400 },
    }, 10);
    expect(listed.breakfast.price).toBe(0);
    expect(listed.lunch.price).toBe(275);
    expect(listed.dinner).toEqual({ available: false, price: 440 });
  });
});
