import { describe, it, expect } from 'vitest';
import { stayTotal } from './roomPricing';
const rules = [{ room_type_id: 'r', start_date: '2026-12-24', end_date: '2026-12-25', price: 9000 }];
describe('date-wise pricing', () => {
  it('uses date-wise price on matching nights and base price otherwise', () => {
    expect(stayTotal('r', 5000, '2026-12-23', '2026-12-26', rules)).toBe(5000 + 9000 + 9000);
  });
  it('ignores rules for other rooms', () => {
    expect(stayTotal('x', 5000, '2026-12-24', '2026-12-25', rules)).toBe(5000);
  });
});
