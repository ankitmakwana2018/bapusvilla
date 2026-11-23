import { describe, it, expect } from 'vitest';
import { mealLines, readMealOptions } from './mealPricing';

describe('booking meals', () => {
  const options = readMealOptions({ breakfast: { available: true, price: 0 }, lunch: { available: true, price: 250 }, dinner: { available: true, price: 400 } });
  it('includes available breakfast without a price as complimentary', () => {
    expect(mealLines(options, [], 2, 3)).toEqual([{ meal: 'breakfast', price: 0, quantity: 6, total: 0 }]);
  });
  it('adds selected lunch charges to the stay', () => {
    expect(mealLines(options, ['lunch'], 2, 3).find(line => line.meal === 'lunch')?.total).toBe(1500);
  });
  it('adds selected dinner charges to the stay', () => {
    expect(mealLines(options, ['dinner'], 2, 3).find(line => line.meal === 'dinner')?.total).toBe(2400);
  });
  it('charges paid breakfast only when selected', () => {
    const paid = readMealOptions({ breakfast: { available: true, price: 100 } });
    expect(mealLines(paid, [], 2, 3)).toEqual([]);
    expect(mealLines(paid, ['breakfast'], 2, 3)[0].total).toBe(600);
  });
  it('does not add unavailable meals even when selected', () => {
    expect(mealLines(readMealOptions({}), ['breakfast', 'lunch', 'dinner'], 2, 3)).toEqual([]);
  });
});