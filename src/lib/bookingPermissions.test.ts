import { describe, expect, it } from 'vitest';
import { bookingConfirmationArgs, canRecordBookingPayment } from './bookingPermissions';

describe('owner payment restrictions', () => {
  it('does not allow an owner to record payment received', () => {
    expect(canRecordBookingPayment(false)).toBe(false);
    expect(canRecordBookingPayment(true)).toBe(true);
  });

  it('discards price changes from an owner confirmation', () => {
    expect(bookingConfirmationArgs('booking-id', false, 500, 'Discount')).toEqual({
      _booking_id: 'booking-id',
    });
  });

  it('keeps the admin discount flow available', () => {
    expect(bookingConfirmationArgs('booking-id', true, 500, 'Discount')).toEqual({
      _booking_id: 'booking-id', _final_price: 500, _discount_reason: 'Discount',
    });
  });
});