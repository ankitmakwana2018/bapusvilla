import { describe, it, expect } from 'vitest';
import { stayTotal, sameDateRates } from './roomPricing';
const rules = [{ room_type_id: 'r', start_date: '2026-12-24', end_date: '2026-12-25', price: 9000 }];
describe('date-wise pricing', () => {
  it('uses date-wise price on matching nights and base price otherwise', () => {
    expect(stayTotal('r', 5000, '2026-12-23', '2026-12-26', rules)).toBe(5000 + 9000 + 9000);
  });
  it('ignores rules for other rooms', () => {
    expect(stayTotal('x', 5000, '2026-12-24', '2026-12-25', rules)).toBe(5000);
  });
});

describe('date-wise rate changes', () => {
  const rate = { start_date: '2026-12-24', end_date: '2026-12-25', price: 9000, label: 'Christmas' };
  it('treats the same rates in another order as unchanged', () => {
    const other = { start_date: '2027-01-01', end_date: '2027-01-02', price: 7000, label: null };
    expect(sameDateRates([rate, other], [other, { ...rate }])).toBe(true);
  });
  it('detects a changed price, a changed date and an added or removed rate', () => {
    expect(sameDateRates([rate], [{ ...rate, price: 9500 }])).toBe(false);
    expect(sameDateRates([rate], [{ ...rate, end_date: '2026-12-26' }])).toBe(false);
    expect(sameDateRates([rate], [])).toBe(false);
  });
});
