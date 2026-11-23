import { describe, expect, it } from 'vitest';
import { canViewPropertyDetails } from './bookingDetails';

describe('property details visibility', () => {
  it('shows property details only after payment is confirmed', () => {
    expect(canViewPropertyDetails('paid')).toBe(true);
  });

  it.each(['pending', 'failed', 'unpaid'])(
    'hides property details when payment status is %s',
    (paymentStatus) => {
      expect(canViewPropertyDetails(paymentStatus)).toBe(false);
    },
  );
});
